"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AttachmentType, LevelKind, NotificationType, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { supabaseAdmin, STORAGE_BUCKET } from "@/lib/supabaseAdmin";
import { toActionError } from "@/lib/actionError";
import { notifyRole } from "@/lib/notify";
import { requireStaff, requireUser } from "@/lib/authz";

const MAX_FILE_SIZE = 20 * 1024 * 1024;

const nameSchema = z.string().trim().min(1, "El nombre es obligatorio").max(200);
const titleSchema = z.string().trim().min(1, "El titulo es obligatorio").max(200);
const bodySchema = z.string().trim().min(1, "El contenido no puede estar vacio").max(5000);
const optionalTextSchema = z
  .string()
  .trim()
  .max(1000)
  .transform((val) => val || null);
const urlSchema = z
  .string()
  .trim()
  .min(1, "La URL es obligatoria")
  .max(2000)
  .refine((val) => /^https?:\/\//i.test(val), "La URL debe empezar con http:// o https://")
  .refine((val) => {
    try {
      new URL(val);
      return true;
    } catch {
      return false;
    }
  }, "La URL no es valida");

function parseOrThrow<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new Error(result.error.issues[0].message);
  }
  return result.data;
}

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

async function classTitleOf(classId: string): Promise<string> {
  const cls = await prisma.class.findUnique({ where: { id: classId }, select: { title: true } });
  return cls?.title ?? "una clase";
}

const levelKindSchema = z.enum(["REGULAR", "CONVERSATION", "LANGUAGE"]);

export async function createLevel(name: string, kind: LevelKind = LevelKind.REGULAR) {
  await requireStaff();
  const cleanName = parseOrThrow(nameSchema, name);
  const cleanKind = parseOrThrow(levelKindSchema, kind);

  try {
    const last = await prisma.level.aggregate({ _max: { order: true } });
    await prisma.level.create({
      data: { name: cleanName, kind: cleanKind, order: (last._max.order ?? -1) + 1 },
    });
  } catch (err) {
    throw toActionError(err, "createLevel");
  }

  revalidatePath("/lobby", "layout");
}

export async function deleteLevel(levelId: string) {
  await requireStaff();

  const groupCount = await prisma.group.count({ where: { levelId } });
  if (groupCount > 0) {
    throw new Error(
      "No se puede eliminar el nivel porque tiene grupos asociados. Elimina o cambia de nivel esos grupos primero."
    );
  }

  try {
    await prisma.level.delete({ where: { id: levelId } });
  } catch (err) {
    throw toActionError(err, "deleteLevel");
  }

  revalidatePath("/lobby", "layout");
}

export async function updateLevel(
  levelId: string,
  name: string,
  description: string,
  kind?: LevelKind
) {
  await requireStaff();
  const cleanName = parseOrThrow(nameSchema, name);
  const cleanDescription = parseOrThrow(optionalTextSchema, description);
  const cleanKind = kind === undefined ? undefined : parseOrThrow(levelKindSchema, kind);

  try {
    await prisma.level.update({
      where: { id: levelId },
      data: { name: cleanName, description: cleanDescription, ...(cleanKind && { kind: cleanKind }) },
    });
  } catch (err) {
    throw toActionError(err, "updateLevel");
  }

  revalidatePath("/lobby", "layout");
}

export async function moveLevel(levelId: string, direction: "up" | "down") {
  await requireStaff();

  try {
    const levels = await prisma.level.findMany({
      orderBy: [{ order: "asc" }, { name: "asc" }],
      select: { id: true },
    });
    const from = levels.findIndex((l) => l.id === levelId);
    const to = direction === "up" ? from - 1 : from + 1;
    if (from === -1 || to < 0 || to >= levels.length) return;

    [levels[from], levels[to]] = [levels[to], levels[from]];
    await prisma.$transaction(
      levels.map((l, index) => prisma.level.update({ where: { id: l.id }, data: { order: index } }))
    );
  } catch (err) {
    throw toActionError(err, "moveLevel");
  }

  revalidatePath("/lobby", "layout");
}

export async function createCourse(levelId: string, title: string) {
  await requireStaff();
  const cleanTitle = parseOrThrow(titleSchema, title);

  try {
    const count = await prisma.course.count({ where: { levelId } });
    await prisma.course.create({
      data: { levelId, title: cleanTitle, order: count },
    });
  } catch (err) {
    throw toActionError(err, "createCourse");
  }

  revalidatePath(`/lobby/${levelId}`);
}

export async function updateCourse(levelId: string, courseId: string, title: string) {
  await requireStaff();
  const cleanTitle = parseOrThrow(titleSchema, title);

  try {
    await prisma.course.update({
      where: { id: courseId },
      data: { title: cleanTitle },
    });
  } catch (err) {
    throw toActionError(err, "updateCourse");
  }

  revalidatePath(`/lobby/${levelId}`);
}

export async function deleteCourse(levelId: string, courseId: string) {
  await requireStaff();

  try {
    await prisma.course.delete({ where: { id: courseId } });
  } catch (err) {
    throw toActionError(err, "deleteCourse");
  }

  revalidatePath(`/lobby/${levelId}`);
}

export async function createClass(
  levelId: string,
  courseId: string,
  title: string,
  description: string
) {
  const teacher = await requireStaff();
  const cleanTitle = parseOrThrow(titleSchema, title);
  const cleanDescription = parseOrThrow(optionalTextSchema, description);

  let newClassId: string;
  try {
    const count = await prisma.class.count({ where: { courseId } });
    const newClass = await prisma.class.create({
      data: {
        courseId,
        title: cleanTitle,
        description: cleanDescription,
        orderIndex: count,
        createdById: teacher.id,
      },
    });
    newClassId = newClass.id;
  } catch (err) {
    throw toActionError(err, "createClass");
  }

  await notifyRole(
    Role.STUDENT,
    NotificationType.NEW_CONTENT,
    `Nueva clase disponible: "${cleanTitle}"`,
    `/lobby/${levelId}/${courseId}/${newClassId}`
  );

  revalidatePath(`/lobby/${levelId}/${courseId}`);
}

const MAX_BULK_CLASSES = 50;

export async function createClassesBulk(levelId: string, courseId: string, rawText: string) {
  const teacher = await requireStaff();

  const lines = rawText
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) {
    throw new Error("Pega al menos un titulo de clase, uno por linea");
  }
  if (lines.length > MAX_BULK_CLASSES) {
    throw new Error(`Podes cargar hasta ${MAX_BULK_CLASSES} clases a la vez`);
  }

  const parsedClasses = lines.map((line) => {
    const [titlePart, ...descriptionParts] = line.split("|");
    return {
      title: parseOrThrow(titleSchema, titlePart),
      description: parseOrThrow(optionalTextSchema, descriptionParts.join("|")),
    };
  });

  try {
    const startIndex = await prisma.class.count({ where: { courseId } });
    await prisma.class.createMany({
      data: parsedClasses.map((cls, i) => ({
        courseId,
        title: cls.title,
        description: cls.description,
        orderIndex: startIndex + i,
        createdById: teacher.id,
      })),
    });
  } catch (err) {
    throw toActionError(err, "createClassesBulk");
  }

  const count = parsedClasses.length;
  await notifyRole(
    Role.STUDENT,
    NotificationType.NEW_CONTENT,
    `${count} clase${count === 1 ? "" : "s"} nueva${count === 1 ? "" : "s"} en el curso`,
    `/lobby/${levelId}/${courseId}`
  );

  revalidatePath(`/lobby/${levelId}/${courseId}`);
  return count;
}

export async function updateClass(
  levelId: string,
  courseId: string,
  classId: string,
  title: string,
  description: string
) {
  await requireStaff();
  const cleanTitle = parseOrThrow(titleSchema, title);
  const cleanDescription = parseOrThrow(optionalTextSchema, description);

  try {
    await prisma.class.update({
      where: { id: classId },
      data: { title: cleanTitle, description: cleanDescription },
    });
  } catch (err) {
    throw toActionError(err, "updateClass");
  }

  revalidatePath(`/lobby/${levelId}/${courseId}`);
  revalidatePath(`/lobby/${levelId}/${courseId}/${classId}`);
}

export async function deleteClass(levelId: string, courseId: string, classId: string) {
  await requireStaff();

  try {
    await prisma.class.delete({ where: { id: classId } });
  } catch (err) {
    throw toActionError(err, "deleteClass");
  }

  revalidatePath(`/lobby/${levelId}/${courseId}`);
}

export async function addContentBlock(
  levelId: string,
  courseId: string,
  classId: string,
  body: string
) {
  await requireStaff();
  const cleanBody = parseOrThrow(bodySchema, body);

  try {
    const count = await prisma.contentBlock.count({ where: { classId } });
    await prisma.contentBlock.create({
      data: { classId, body: cleanBody, order: count },
    });
  } catch (err) {
    throw toActionError(err, "addContentBlock");
  }

  await notifyRole(
    Role.STUDENT,
    NotificationType.NEW_CONTENT,
    `Nuevo contenido en "${await classTitleOf(classId)}"`,
    `/lobby/${levelId}/${courseId}/${classId}`
  );

  revalidatePath(`/lobby/${levelId}/${courseId}/${classId}`);
}

export async function updateContentBlock(
  levelId: string,
  courseId: string,
  classId: string,
  blockId: string,
  body: string
) {
  await requireStaff();
  const cleanBody = parseOrThrow(bodySchema, body);

  try {
    await prisma.contentBlock.update({
      where: { id: blockId },
      data: { body: cleanBody },
    });
  } catch (err) {
    throw toActionError(err, "updateContentBlock");
  }

  revalidatePath(`/lobby/${levelId}/${courseId}/${classId}`);
}

export async function deleteContentBlock(
  levelId: string,
  courseId: string,
  classId: string,
  blockId: string
) {
  await requireStaff();

  try {
    await prisma.contentBlock.delete({ where: { id: blockId } });
  } catch (err) {
    throw toActionError(err, "deleteContentBlock");
  }

  revalidatePath(`/lobby/${levelId}/${courseId}/${classId}`);
}

export async function addAttachmentLink(
  levelId: string,
  courseId: string,
  classId: string,
  url: string,
  filename: string
) {
  const teacher = await requireStaff();
  const cleanUrl = parseOrThrow(urlSchema, url);
  const cleanFilename = parseOrThrow(optionalTextSchema, filename);

  try {
    await prisma.attachment.create({
      data: {
        classId,
        type: AttachmentType.LINK,
        url: cleanUrl,
        filename: cleanFilename,
        uploadedById: teacher.id,
      },
    });
  } catch (err) {
    throw toActionError(err, "addAttachmentLink");
  }

  await notifyRole(
    Role.STUDENT,
    NotificationType.NEW_CONTENT,
    `Nuevo material en "${await classTitleOf(classId)}"`,
    `/lobby/${levelId}/${courseId}/${classId}`
  );

  revalidatePath(`/lobby/${levelId}/${courseId}/${classId}`);
}

export async function addAttachmentFile(
  levelId: string,
  courseId: string,
  classId: string,
  formData: FormData
) {
  const teacher = await requireStaff();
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
    console.error("[addAttachmentFile] Supabase upload error:", uploadError);
    throw new Error("No se pudo subir el archivo. Intenta de nuevo.");
  }

  const {
    data: { publicUrl },
  } = supabaseAdmin.storage.from(STORAGE_BUCKET).getPublicUrl(path);

  try {
    await prisma.attachment.create({
      data: {
        classId,
        type,
        url: publicUrl,
        filename: file.name,
        uploadedById: teacher.id,
      },
    });
  } catch (err) {
    await supabaseAdmin.storage.from(STORAGE_BUCKET).remove([path]);
    throw toActionError(err, "addAttachmentFile");
  }

  await notifyRole(
    Role.STUDENT,
    NotificationType.NEW_CONTENT,
    `Nuevo material en "${await classTitleOf(classId)}"`,
    `/lobby/${levelId}/${courseId}/${classId}`
  );

  revalidatePath(`/lobby/${levelId}/${courseId}/${classId}`);
}

export async function deleteAttachment(
  levelId: string,
  courseId: string,
  classId: string,
  attachmentId: string
) {
  await requireStaff();

  let attachment;
  try {
    attachment = await prisma.attachment.delete({ where: { id: attachmentId } });
  } catch (err) {
    throw toActionError(err, "deleteAttachment");
  }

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

  try {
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
  } catch (err) {
    throw toActionError(err, "setClassCompletion");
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
  const cleanBody = parseOrThrow(bodySchema, body);

  try {
    await prisma.comment.create({
      data: { classId, authorId: user.id, body: cleanBody },
    });
  } catch (err) {
    throw toActionError(err, "addComment");
  }

  if (user.role === Role.STUDENT) {
    await notifyRole(
      Role.TEACHER,
      NotificationType.NEW_COMMENT,
      `${user.name} comento en "${await classTitleOf(classId)}"`,
      `/lobby/${levelId}/${courseId}/${classId}`
    );
  }

  revalidatePath(`/lobby/${levelId}/${courseId}/${classId}`);
}

export async function deleteComment(
  levelId: string,
  courseId: string,
  classId: string,
  commentId: string
) {
  await requireStaff();

  try {
    await prisma.comment.delete({ where: { id: commentId } });
  } catch (err) {
    throw toActionError(err, "deleteComment");
  }

  revalidatePath(`/lobby/${levelId}/${courseId}/${classId}`);
}
