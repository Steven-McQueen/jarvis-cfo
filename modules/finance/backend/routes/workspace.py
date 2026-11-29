"""Workspace inbox endpoints (/api/workspace/*)."""

from fastapi import APIRouter, HTTPException

from services import workspace_inbox

router = APIRouter(prefix="/api/workspace")


@router.get("/inbox")
def get_inbox():
    """Notes that scheduled jobs left for the Workspace, oldest first."""
    return {"items": workspace_inbox.list_items()}


@router.delete("/inbox/{item_id}")
def delete_inbox_item(item_id: str):
    """Remove an item once it was pinned to a workspace or dismissed."""
    if not workspace_inbox.remove_item(item_id):
        raise HTTPException(status_code=404, detail="Inbox item not found")
    return {"ok": True}
