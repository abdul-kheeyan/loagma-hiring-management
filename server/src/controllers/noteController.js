// HTTP adapter for private application notes.
import { z } from "zod";
import { createNote, listNotes } from "../services/noteService.js";

export const createNoteSchema = z.object({
  content: z.string().trim().min(1, "Note cannot be empty").max(5000),
});

export async function listNotesController(request, response) {
  response.json({ success: true, data: await listNotes(request.params.id) });
}

export async function createNoteController(request, response) {
  response.status(201).json({
    success: true,
    data: await createNote(request.params.id, request.validated.content),
  });
}
