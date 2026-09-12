"use server";

import { revalidatePath } from "next/cache";
import { AttachmentType } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { supabaseAdmin, STORAGE_BUCKET } from "@/lib/supabaseAdmin";

const MAX_FILE_SIZE = 20 * 1024 * 1024;

function inferAttachmentType(mimeType: string): AttachmentType | null {
  if (mimeType === "application/pdf") return AttachmentType.PDF;
  if (mimeType.startsWith("video/")) return AttachmentType.VIDEO;
  if (mimeType.startsWith("audio/")) return AttachmentType.AUDIO;
  if (mimeType.startsWith("image/")) return AttachmentType.IMAGE;
  return null;
}

function sanitizeFilename(name: string) {
  return name.replace(/[^a-zA-Z0-9.\-_]/g, "_");
}

function storagePathFromUrl(url: string): string | null {
  const marker = `/object/public/${STORAGE_BUCKET}/`;
  const index = url.indexOf(marker);
  if (index === -1) return null;
  return url.slice(index + marker.length);
}

async function requireTeacher() {
  const session = await auth();
  if (!session?.user || session.user.role !== "TEACHER") {
    throw new Error("Solo un profesor puede realizar esta accion");
  }
  return session.user;
}

async function requireUser() {
  const session = await auth();
  if (!session?.user) {
    throw new Error("Necesitas iniciar sesion");
  }
  return session.user;
}

export async function updateLevel(levelId: string, name: string, description: string) {
  await requireTeacher();
  if (!name.trim()) throw new Error("El nombre es obligatorio");

  await prisma.level.update({
    where: { id: levelId },
    data: { name: name.trim(), description: description.trim() || null },
  });

  revalidatePath("/lobby");
}

export async function createCourse(levelId: string, title: string) {
  await requireTeacher();
  if (!title.trim()) throw new Error("El titulo es obligatorio");

  const count = await prisma.course.count({ where: { levelId } });
  await prisma.course.create({
    data: { levelId, title: title.trim(), order: count },
  });

  revalidatePath(`/lobby/${levelId}`);
}

export async function updateCourse(levelId: string, courseId: string, title: string) {
  await requireTeacher();
  if (!title.trim()) throw new Error("El titulo es obligatorio");

  await prisma.course.update({
    where: { id: courseId },
    data: { title: title.trim() },
  });

  revalidatePath(`/lobby/${levelId}`);
}

export async function deleteCourse(levelId: string, courseId: string) {
  await requireTeacher();
  await prisma.course.delete({ where: { id: courseId } });
  revalidatePath(`/lobby/${levelId}`);
}

export async function createClass(
  levelId: string,
  courseId: string,
  title: string,
  description: string
) {
  const teacher = await requireTeacher();
  if (!title.trim()) throw new Error("El titulo es obligatorio");

  const count = await prisma.class.count({ where: { courseId } });
  await prisma.class.create({
    data: {
      courseId,
      title: title.trim(),
      description: description.trim() || null,
      orderIndex: count,
      createdById: teacher.id,
    },
  });

  revalidatePath(`/lobby/${levelId}/${courseId}`);
}

export async function updateClass(
  levelId: string,
  courseId: string,
  classId: string,
  title: string,
  description: string
) {
  await requireTeacher();
  if (!title.trim()) throw new Error("El titulo es obligatorio");

  await prisma.class.update({
    where: { id: classId },
    data: { title: title.trim(), description: description.trim() || null },
  });

  revalidatePath(`/lobby/${levelId}/${courseId}`);
  revalidatePath(`/lobby/${levelId}/${courseId}/${classId}`);
}

export async function deleteClass(levelId: string, courseId: string, classId: string) {
  await requireTeacher();
  await prisma.class.delete({ where: { id: classId } });
  revalidatePath(`/lobby/${levelId}/${courseId}`);
}

export async function addContentBlock(
  levelId: string,
  courseId: string,
  classId: string,
  body: string
) {
  await requireTeacher();
  if (!body.trim()) throw new Error("El contenido no puede estar vacio");

  const count = await prisma.contentBlock.count({ where: { classId } });
  await prisma.contentBlock.create({
    data: { classId, body: body.trim(), order: count },
  });

  revalidatePath(`/lobby/${levelId}/${courseId}/${classId}`);
}

export async function updateContentBlock(
  levelId: string,
  courseId: string,
  classId: string,
  blockId: string,
  body: string
) {
  await requireTeacher();
  if (!body.trim()) throw new Error("El contenido no puede estar vacio");

  await prisma.contentBlock.update({
    where: { id: blockId },
    data: { body: body.trim() },
  });

  revalidatePath(`/lobby/${levelId}/${courseId}/${classId}`);
}

export async function deleteContentBlock(
  levelId: string,
  courseId: string,
  classId: string,
  blockId: string
) {
  await requireTeacher();
  await prisma.contentBlock.delete({ where: { id: blockId } });
  revalidatePath(`/lobby/${levelId}/${courseId}/${classId}`);
}

export async function addAttachmentLink(
  levelId: string,
  courseId: string,
  classId: string,
  url: string,
  filename: string
) {
  const teacher = await requireTeacher();
  if (!url.trim()) throw new Error("La URL es obligatoria");

  await prisma.attachment.create({
    data: {
      classId,
      type: AttachmentType.LINK,
      url: url.trim(),
      filename: filename.trim() || null,
      uploadedById: teacher.id,
    },
  });

  revalidatePath(`/lobby/${levelId}/${courseId}/${classId}`);
}

export async function addAttachmentFile(
  levelId: string,
  courseId: string,
  classId: string,
  formData: FormData
) {
  const teacher = await requireTeacher();
  const file = formData.get("file");

  if (!(file instanceof File) || file.size === 0) {
    throw new Error("Selecciona un archivo");
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new Error("El archivo supera el tamaño maximo permitido (20MB)");
  }

  const type = inferAttachmentType(file.type);
  if (!type) {
    throw new Error("Tipo de archivo no soportado. Se admiten PDF, video, audio e imagenes.");
  }

  const path = `${classId}/${Date.now()}-${sanitizeFilename(file.name)}`;
  const bytes = Buffer.from(await file.arrayBuffer());

  const { error: uploadError } = await supabaseAdmin.storage
    .from(STORAGE_BUCKET)
    .upload(path, bytes, { contentType: file.type });

  if (uploadError) {
    throw new Error(`Error al subir el archivo: ${uploadError.message}`);
  }

  const {
    data: { publicUrl },
  } = supabaseAdmin.storage.from(STORAGE_BUCKET).getPublicUrl(path);

  await prisma.attachment.create({
    data: {
      classId,
      type,
      url: publicUrl,
      filename: file.name,
      uploadedById: teacher.id,
    },
  });

  revalidatePath(`/lobby/${levelId}/${courseId}/${classId}`);
}

export async function deleteAttachment(
  levelId: string,
  courseId: string,
  classId: string,
  attachmentId: string
) {
  await requireTeacher();

  const attachment = await prisma.attachment.delete({ where: { id: attachmentId } });

  if (attachment.type !== AttachmentType.LINK) {
    const path = storagePathFromUrl(attachment.url);
    if (path) {
      await supabaseAdmin.storage.from(STORAGE_BUCKET).remove([path]);
    }
  }

  revalidatePath(`/lobby/${levelId}/${courseId}/${classId}`);
}

export async function setClassCompletion(
  levelId: string,
  courseId: string,
  classId: string,
  completed: boolean
) {
  const user = await requireUser();

  if (completed) {
    await prisma.classCompletion.upsert({
      where: { userId_classId: { userId: user.id, classId } },
      update: {},
      create: { userId: user.id, classId },
    });
  } else {
    await prisma.classCompletion.deleteMany({
      where: { userId: user.id, classId },
    });
  }

  revalidatePath(`/lobby/${levelId}/${courseId}`);
  revalidatePath(`/lobby/${levelId}/${courseId}/${classId}`);
}

export async function addComment(
  levelId: string,
  courseId: string,
  classId: string,
  body: string
) {
  const user = await requireUser();
  if (!body.trim()) throw new Error("El comentario no puede estar vacio");

  await prisma.comment.create({
    data: { classId, authorId: user.id, body: body.trim() },
  });

  revalidatePath(`/lobby/${levelId}/${courseId}/${classId}`);
}
