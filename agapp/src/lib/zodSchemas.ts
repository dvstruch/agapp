import { z } from 'zod'

export const registerSchema = z.object({
  email: z.string().email('Некорректный email'),
  password: z.string().min(8, 'Минимум 8 символов'),
  nickname: z
    .string()
    .min(3, 'Минимум 3 символа')
    .max(24, 'Максимум 24 символа')
    .regex(/^[a-zA-Zа-яА-Я0-9_-]+$/, 'Только буквы, цифры, _ и -'),
})

export const loginSchema = z.object({
  email: z.string().email('Некорректный email'),
  password: z.string().min(1, 'Введите пароль'),
})

export const resetRequestSchema = z.object({
  email: z.string().email('Некорректный email'),
})

export const newPasswordSchema = z.object({
  password: z.string().min(8, 'Минимум 8 символов'),
})

export const paletteSchema = z.object({
  name: z.string().min(1, 'Введите название').max(60, 'Слишком длинное название'),
  is_public: z.boolean().default(false),
})

export const noteSchema = z.object({
  content: z.string().max(4000, 'Слишком длинная заметка'),
})

export const paletteReportSchema = z.object({
  reason: z.string().min(3, 'Опишите причину жалобы').max(500),
})

export const bookAdminSchema = z.object({
  slug: z
    .string()
    .min(2)
    .regex(/^[a-z0-9-]+$/, 'Только латиница в нижнем регистре, цифры и дефис'),
  title: z.string().min(1, 'Введите название'),
  description: z.string().optional(),
  status: z.enum(['draft', 'published', 'hidden']),
  is_new: z.boolean().default(false),
})

export const newsAdminSchema = z.object({
  title: z.string().min(1, 'Введите заголовок'),
  content_md: z.string().min(1, 'Текст не может быть пустым'),
  status: z.enum(['draft', 'published', 'hidden']),
})
