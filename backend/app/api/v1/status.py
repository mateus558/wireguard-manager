from fastapi import APIRouter, HTTPException
from app.core import sys_exec

router = APIRouter()

@router.get("")
def get_status():
    try:
        output = sys_exec.get_wg_status()
        return {"status": "running", "output": output}
    except sys_exec.SystemError as e:
        return {"status": "error", "message": str(e)}
