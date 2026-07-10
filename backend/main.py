import os
import difflib
import logging
from fastapi import FastAPI, UploadFile, File, Form, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, Column, Integer, String, Text
from sqlalchemy.orm import declarative_base, sessionmaker, Session
from core import calculate_similarity
from generator import apply_obfuscation

logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(message)s')
logger = logging.getLogger('plagiator')

DATABASE_URL = os.getenv("DATABASE_URL", "mysql+pymysql://root:root@db:3306/plagiator_db")

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)
Base = declarative_base()


class StoredFile(Base):
    __tablename__ = "files"
    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String(255), nullable=False)
    content = Column(Text, nullable=False)


Base.metadata.create_all(bind=engine)

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@app.post("/api/v1/files")
async def upload_file(file: UploadFile = File(...), db: Session = Depends(get_db)):
    content = (await file.read()).decode("utf-8")
    logger.info('upload_file filename=%s content_length=%s', file.filename, len(content))
    stored_file = StoredFile(filename=file.filename, content=content)
    db.add(stored_file)
    db.commit()
    db.refresh(stored_file)
    logger.info('upload_file saved id=%s filename=%s', stored_file.id, stored_file.filename)
    return {"id": stored_file.id, "filename": stored_file.filename}


@app.get("/api/v1/files")
def list_files(db: Session = Depends(get_db)):
    files = db.query(StoredFile).all()
    logger.info('list_files count=%s', len(files))
    return [{"id": file.id, "filename": file.filename} for file in files]


@app.get("/api/v1/files/{file_id}")
def get_file(file_id: int, db: Session = Depends(get_db)):
    logger.info('get_file file_id=%s', file_id)
    db_file = db.query(StoredFile).filter(StoredFile.id == file_id).first()
    if db_file is None:
        logger.warning('get_file not_found file_id=%s', file_id)
        raise HTTPException(status_code=404, detail="File not found")
    return {"id": db_file.id, "filename": db_file.filename, "content": db_file.content}


@app.delete("/api/v1/files/{file_id}")
def delete_file(file_id: int, db: Session = Depends(get_db)):
    logger.info('delete_file file_id=%s', file_id)
    db_file = db.query(StoredFile).filter(StoredFile.id == file_id).first()
    if db_file is None:
        logger.warning('delete_file not_found file_id=%s', file_id)
        raise HTTPException(status_code=404, detail="File not found")
    db.delete(db_file)
    db.commit()
    logger.info('delete_file deleted_id=%s', file_id)
    return {"status": "success", "deleted_id": file_id}


@app.post("/api/v1/generate")
def generate_file(source_file_id: int = Form(...), db: Session = Depends(get_db)):
    logger.info('generate_file source_file_id=%s', source_file_id)
    db_file = db.query(StoredFile).filter(StoredFile.id == source_file_id).first()
    if db_file is None:
        logger.warning('generate_file not_found source_file_id=%s', source_file_id)
        raise HTTPException(status_code=404, detail="File not found")

    new_code_string, report_text_string = apply_obfuscation(db_file.content, db_file.filename)
    generated_file = StoredFile(filename=f"obf_{db_file.filename}", content=new_code_string)
    report_filename = f"report_{db_file.filename.rsplit('.', 1)[0]}.txt" if db_file.filename.endswith(".py") else f"report_{db_file.filename}.txt"
    report_file = StoredFile(filename=report_filename, content=report_text_string)
    db.add(generated_file)
    db.add(report_file)
    db.commit()
    db.refresh(generated_file)
    db.refresh(report_file)
    logger.info('generate_file saved generated_id=%s report_id=%s', generated_file.id, report_file.id)
    return {"status": "success", "generated_file_id": generated_file.id, "report_file_id": report_file.id}


@app.post("/api/v1/compare")
async def compare_files(
    file1_id: int | None = Form(None),
    file1_upload: UploadFile | None = File(None),
    file2_id: int | None = Form(None),
    file2_upload: UploadFile | None = File(None),
    db: Session = Depends(get_db),
):
    logger.info('compare_files request received file1_id=%s file2_id=%s file1_upload=%s file2_upload=%s', file1_id, file2_id, file1_upload.filename if file1_upload else None, file2_upload.filename if file2_upload else None)
    async def resolve_file(upload_file, file_id):
        if upload_file is not None:
            return (await upload_file.read()).decode("utf-8")
        if file_id is not None:
            stored_file = db.query(StoredFile).filter(StoredFile.id == file_id).first()
            if stored_file is None:
                logger.warning('compare_files file_not_found file_id=%s', file_id)
                raise HTTPException(status_code=404, detail="File not found")
            return stored_file.content
        raise HTTPException(status_code=400, detail="File input missing")

    text1 = await resolve_file(file1_upload, file1_id)
    text2 = await resolve_file(file2_upload, file2_id)
    score = calculate_similarity(text1, text2)
    diff = "\n".join(
        difflib.unified_diff(
            text1.splitlines(),
            text2.splitlines(),
            fromfile="file1",
            tofile="file2",
            lineterm="",
        )
    )
    logger.info('compare_files score=%s diff_length=%s', score, len(diff))
    return {"score": score, "diff": diff}
