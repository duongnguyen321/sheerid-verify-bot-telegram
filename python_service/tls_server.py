import uvicorn
from fastapi import FastAPI, HTTPException, Body
from pydantic import BaseModel
from typing import Dict, Any, Optional
from curl_cffi.requests import AsyncSession
import json
import logging

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger("tls_server")

app = FastAPI(title="TLS Spoofing Proxy Service")

class ProxyRequest(BaseModel):
    method: str
    url: str
    headers: Optional[Dict[str, str]] = None
    body: Optional[Any] = None  # Can be dict or string
    proxy: Optional[str] = None
    timeout: int = 60
    impersonate: str = "chrome"  # Default impersonation

@app.get("/health")
async def health_check():
    return {"status": "ok", "service": "tls-proxy"}

@app.post("/request")
async def proxy_request(req: ProxyRequest):
    logger.info(f"Incoming request: {req.method} {req.url}")
    
    # Try with proxy first, then fallback to direct
    use_proxy = req.proxy is not None
    attempt = 0
    max_attempts = 2 if use_proxy else 1
    
    while attempt < max_attempts:
        attempt += 1
        try:
            return await _do_request(req, use_proxy=(use_proxy and attempt == 1))
        except Exception as e:
            if attempt == 1 and use_proxy:
                logger.warning(f"Proxy failed, retrying without proxy: {str(e)}")
                continue
            raise

async def _do_request(req: ProxyRequest, use_proxy: bool = True):
    
    try:
        # Prepare proxies
        proxies = None
        if use_proxy and req.proxy:
            # Ensure scheme exists
            proxy_url = req.proxy
            if "://" not in proxy_url:
                proxy_url = f"http://{proxy_url}"
            proxies = {"http": proxy_url, "https": proxy_url}
            
            # Log proxy usage (masked)
            import re
            masked = re.sub(r':([^:@]+)@', ':****@', proxy_url)
            logger.info(f"Using proxy: {masked}")
        
        # Prepare headers
        headers = req.headers or {}
        
        # CRITICAL: Remove User-Agent to avoid mismatch with TLS fingerprint (impersonate handles it)
        # If we send a Firefox UA with a Chrome TLS fingerprint, we get flagged.
        keys_to_remove = [k for k in headers.keys() if k.lower() == 'user-agent']
        for k in keys_to_remove:
            logger.info(f"Removing custom User-Agent to match TLS fingerprint: {headers[k]}")
            del headers[k]
        
        # Prepare body
        data = None
        json_data = None
        
        if req.body:
            if isinstance(req.body, dict):
                json_data = req.body
            else:
                data = req.body

        # Increase connection timeout specifically
        async with AsyncSession(impersonate=req.impersonate, proxies=proxies, timeout=req.timeout) as session:
            response = await session.request(
                method=req.method,
                url=req.url,
                headers=headers, # Headers without UA
                data=data,
                json=json_data,
                # Session has timeout, request inherits or overrides? Better set on session or both
            )
            
            # Try to parse JSON response, fallback to text
            try:
                resp_body = response.json()
            except:
                resp_body = response.text
                
            return {
                "status": response.status_code,
                "headers": dict(response.headers),
                "data": resp_body,
                "url": str(response.url)
            }
            
    except Exception as e:
        import traceback
        error_msg = f"Request failed: {str(e)}\n{traceback.format_exc()}"
        logger.error(error_msg)
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000)
