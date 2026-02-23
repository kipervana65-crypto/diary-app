from fastapi import FastAPI, Depends, status, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from models import Note, User
from schemas import CreateNote, SchemaNote, CreateUser, SchemaUser
from db_depends import get_db
from sqlalchemy import select, update, delete
from fastapi.middleware.cors import CORSMiddleware
app=FastAPI()
print("API FILE LOADED:", __file__)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post('/create_user', response_model=SchemaUser, status_code=status.HTTP_200_OK)
def create_user(u: CreateUser, session: Session = Depends(get_db)):
    us=User(**u.model_dump())
    session.add(us)
    try:
        session.commit()
    except IntegrityError:
        session.rollback()
        raise HTTPException(
            status_code=409,
            detail="User with this email already exists"
        )
    session.refresh(us)
    return us

@app.get('/sign_up', response_model=SchemaUser)
def get_user(u: CreateUser, session: Session = Depends(get_db)):
    stmt=select(User).where(User.email==u.email)
    r=session.execute(stmt).scalar_one_or_none()

    if r is None:
        raise HTTPException(status_code=400, detail="Account not found")

    if u.password!=r.password:
        raise HTTPException(status_code=400, detail="Invalid password")

    return r

@app.get('/notes/{user_id}', response_model=list[SchemaNote], status_code=status.HTTP_200_OK)
def get_notes(user_id, session: Session = Depends(get_db)):
    stmt=select(Note).where(Note.user_id==user_id)
    r=session.scalars(stmt).all
    return r

@app.get('/note/{note_id}', response_model=SchemaNote, status_code=status.HTTP_200_OK)
def get_note(note_id, session: Session = Depends(get_db)):
    n=session.get(Note, note_id)

    if not n:
        raise HTTPException(
            status_code=404,
            detail="Note not found"
        )
    return n

@app.post('/add_notes/{user_id}', response_model=SchemaNote, status_code=status.HTTP_200_OK)
def add_notes(user_id, note: CreateNote, session: Session = Depends(get_db)):
    n=Note(**note.model_dump())
    r=session.get(User, user_id)
    if not r:
        raise HTTPException(status_code=404, detail="User not found")
    r.notes.append(n)
    session.commit()
    session.refresh(n)
    return n

@app.put('/update_note/{note_id}', response_model=SchemaNote)
def update_note(note_id, note: CreateNote, session: Session = Depends(get_db)):
    n=session.get(Note, note_id)
    if not n:
        raise HTTPException(
            status_code=404,
            detail="Note not found"
        )
    session.execute(
        update(Note)
        .where(Note.id==note_id)
        .values(**note.model_dump())
    )
    session.commit()
    session.refresh(n)
    return n

@app.delete('/delete_note/{note_id}', status_code=status.HTTP_200_OK)
def delete_note(note_id, session: Session = Depends(get_db)):
    n=session.get(Note, note_id)
    if not n:
        raise HTTPException(
            status_code=404,
            detail="Note not found"
        )
    session.execute(
        delete(Note)
        .where(Note.id==note_id)
    )
    session.commit()
    return {'message': 'Note deleted'}

from fastapi import Request
from fastapi.responses import Response

@app.options("/create_user")
async def options_create_user(request: Request):
    # временно — чтобы OPTIONS точно не был 405
    origin = request.headers.get("origin", "*")
    return Response(
        status_code=200,
        headers={
            "Access-Control-Allow-Origin": origin,
            "Access-Control-Allow-Methods": "POST, OPTIONS",
            "Access-Control-Allow-Headers": request.headers.get("access-control-request-headers", "*"),
        },
    )