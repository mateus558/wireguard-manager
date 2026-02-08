from fastapi import APIRouter, HTTPException
from app.core import sys_exec

router = APIRouter()

@router.get("/")
def get_status():
    try:
        # returns raw string output for now
        return {"output": sys_exec.get_wg_status()}
    except sys_exec.SystemError as e:
        # If running locally without wg, might fail.
        return {"status": "error", "message": str(e)}
