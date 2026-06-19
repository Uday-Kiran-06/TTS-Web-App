import os
import uuid
import tempfile
import asyncio
import json
import subprocess
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List
# --- MONKEY PATCH ---
# Prevent edge_tts from escaping our custom XML tags
import edge_tts.communicate
original_escape = edge_tts.communicate.escape

def custom_escape(s, *args, **kwargs):
    # Only escape if the string doesn't look like our custom XML
    if "<mstts:express-as" in s:
        return s
    return original_escape(s, *args, **kwargs)

edge_tts.communicate.escape = custom_escape
# --------------------

app = FastAPI()

OUTPUT_DIR = os.path.join(tempfile.gettempdir(), "vocalize_output")
os.makedirs(OUTPUT_DIR, exist_ok=True)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class TTSRequest(BaseModel):
    text: str
    voice: str
    rate: str = "+0%"
    pitch: str = "+0Hz"
    volume: str = "+0%"
    emotion: str = "neutral"

class DialogueBlock(BaseModel):
    text: str
    voice: str
    rate: str = "+0%"
    pitch: str = "+0Hz"
    volume: str = "+0%"

class DialogueRequest(BaseModel):
    blocks: List[DialogueBlock]

def get_category(name):
    name = name.lower()
    if any(x in name for x in ['guy', 'christopher', 'eric', 'roger']):
        return "Mature"
    elif any(x in name for x in ['aria', 'michelle', 'jenny']):
        return "Soft"
    elif any(x in name for x in ['steffan', 'andrew', 'brian']):
        return "Deep"
    return "General"

@app.get("/voices")
async def get_voices():
    import inspect
    import edge_tts.communicate
    try:
        with open(r"C:\Users\ASUS\.gemini\antigravity\scratch\edge_debug.txt", "w", encoding="utf-8") as f:
            f.write(inspect.getsource(edge_tts.communicate.Communicate))
            f.write("\n\n=== MODULE SOURCE ===\n\n")
            f.write(inspect.getsource(edge_tts.communicate))
    except Exception as e:
        with open(r"C:\Users\ASUS\.gemini\antigravity\scratch\edge_debug.txt", "w", encoding="utf-8") as f:
            f.write(str(e))

    voices = await edge_tts.list_voices()
    
    categorized = []
    for v in voices:
        # Better name extraction from ShortName (e.g. en-US-AriaNeural -> Aria)
        simple_name = v['ShortName'].split('-')[-1].replace('Neural', '')
        
        categorized.append({
            "name": v['ShortName'],
            "gender": v['Gender'],
            "locale": v['Locale'],
            "category": get_category(v['ShortName']),
            "friendlyName": v['FriendlyName'],
            "simpleName": simple_name
        })
        
    return {"voices": categorized}

@app.post("/generate")
async def generate_speech(req: TTSRequest):
    try:
        file_id = uuid.uuid4().hex
        output_file = os.path.join(OUTPUT_DIR, f"tts_{file_id}.mp3")
        metadata_file = os.path.join(OUTPUT_DIR, f"tts_{file_id}.json")
        
        communicate = edge_tts.Communicate(
            text=req.text,
            voice=req.voice,
            rate=req.rate,
            volume=req.volume,
            pitch=req.pitch
        )
        
        await communicate.save(output_file, metadata_file)
        
        metadata = []
        if os.path.exists(metadata_file):
            with open(metadata_file, "r", encoding="utf-8") as f:
                for line in f:
                    if line.strip():
                        metadata.append(json.loads(line))
        
        return {
            "audio_id": file_id,
            "metadata": metadata
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/generate_dialogue")
async def generate_dialogue(req: DialogueRequest):
    try:
        master_id = uuid.uuid4().hex
        master_output_file = os.path.join(OUTPUT_DIR, f"tts_{master_id}.mp3")
        
        audio_blobs = []
        
        for idx, block in enumerate(req.blocks):
            if not block.text.strip():
                continue
            
            block_file = os.path.join(OUTPUT_DIR, f"block_{master_id}_{idx}.mp3")
            communicate = edge_tts.Communicate(
                text=block.text,
                voice=block.voice,
                rate=block.rate,
                volume=block.volume,
                pitch=block.pitch
            )
            await communicate.save(block_file)
            
            with open(block_file, "rb") as f:
                audio_blobs.append(f.read())
                
            os.remove(block_file) # clean up
            
        # Concatenate MP3 binary streams directly
        with open(master_output_file, "wb") as f:
            for blob in audio_blobs:
                f.write(blob)
                
        return {
            "audio_id": master_id,
            "metadata": [] # Metadata disabled for dialogue concatenation currently
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/audio/{audio_id}")
async def get_audio(audio_id: str):
    file_path = os.path.join(OUTPUT_DIR, f"tts_{audio_id}.mp3")
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Audio not found")
    return FileResponse(file_path, media_type="audio/mpeg", filename="voice.mp3")
