"use server";

import { revalidatePath } from "next/cache";
import { AttachmentType } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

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

export async function createCourse(levelId: string, title: string) {
  await requireTeacher();
  if (!title.trim()) throw new Error("El titulo es obligatorio");

  const count = await prisma.course.count({ where: { levelId } });
  await prisma.course.create({
    data: { levelId, title: title.trim(), order: count },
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

export async function deleteAttachment(
  levelId: string,
  courseId: string,
  classId: string,
  attachmentId: string
) {
  await requireTeacher();
  await prisma.attachment.delete({ where: { id: attachmentId } });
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
