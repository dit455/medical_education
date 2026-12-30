"""Small helpers shared across the route modules."""


# status_ values: 1 = Active, 0 = Inactive, 2 = Deleted (soft delete - the row
# stays in the database but is hidden from dropdowns and non-admin lists).
DELETED = 2


def status_to_label(status_):
    if status_ == DELETED:
        return "Deleted"
    return "Active" if status_ else "Inactive"


def label_to_status(label):
    return 1 if label == "Active" else 0


def board_column(board):
    """Maps a 'BOME'/'BOEN' board string to its status column name."""
    if board == "BOME":
        return "bome_status"
    if board == "BOEN":
        return "boen_status"
    raise ValueError("board must be 'BOME' or 'BOEN'")


def actor_from_body(body):
    """Username of whoever made this request, for created_by/updated_by
    columns - the frontend sends the signed-in user's username as `actor`.
    Falls back to "system" for callers that don't have one (e.g. scripts).
    """
    return (body.get("actor") or "").strip() or "system"