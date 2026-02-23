import { z } from 'zod';
import { insertUserSchema, insertHealthMetricSchema, insertConversationSchema, users, healthMetrics, conversations, messages, families, insertFamilySchema } from './schema';

export const errorSchemas = {
  validation: z.object({ message: z.string(), field: z.string().optional() }),
  notFound: z.object({ message: z.string() }),
  unauthorized: z.object({ message: z.string() }),
  internal: z.object({ message: z.string() }),
};

export const api = {
  auth: {
    login: {
      method: 'POST' as const,
      path: '/api/auth/login' as const,
      input: z.object({ username: z.string(), password: z.string() }),
      responses: {
        200: z.object({ user: z.custom<typeof users.$inferSelect>() }),
        401: errorSchemas.unauthorized,
      },
    },
    register: {
      method: 'POST' as const,
      path: '/api/auth/register' as const,
      input: insertUserSchema,
      responses: {
        201: z.object({ user: z.custom<typeof users.$inferSelect>() }),
        400: errorSchemas.validation,
      },
    },
    me: {
      method: 'GET' as const,
      path: '/api/auth/me' as const,
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    },
    logout: {
      method: 'POST' as const,
      path: '/api/auth/logout' as const,
      responses: {
        200: z.object({ message: z.string() }),
      },
    }
  },
  metrics: {
    list: {
      method: 'GET' as const,
      path: '/api/metrics' as const,
      responses: {
        200: z.array(z.custom<typeof healthMetrics.$inferSelect>()),
        401: errorSchemas.unauthorized,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/metrics' as const,
      input: insertHealthMetricSchema.omit({ userId: true }),
      responses: {
        201: z.custom<typeof healthMetrics.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    },
  },
  family: {
    get: {
      method: 'GET' as const,
      path: '/api/family' as const,
      responses: {
        200: z.object({
          family: z.custom<typeof families.$inferSelect>(),
          members: z.array(z.custom<typeof users.$inferSelect>()),
        }),
        404: errorSchemas.notFound,
        401: errorSchemas.unauthorized,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/family' as const,
      input: z.object({ name: z.string() }),
      responses: {
        201: z.custom<typeof families.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    },
    addMember: {
      method: 'POST' as const,
      path: '/api/family/members' as const,
      input: z.object({ username: z.string() }),
      responses: {
        200: z.object({ message: z.string() }),
        401: errorSchemas.unauthorized,
        404: errorSchemas.notFound,
      },
    }
  },
  chat: {
    conversations: {
      method: 'GET' as const,
      path: '/api/chat/conversations' as const,
      responses: {
        200: z.array(z.custom<typeof conversations.$inferSelect>()),
        401: errorSchemas.unauthorized,
      },
    },
    messages: {
      method: 'GET' as const,
      path: '/api/chat/conversations/:id/messages' as const,
      responses: {
        200: z.array(z.custom<typeof messages.$inferSelect>()),
        401: errorSchemas.unauthorized,
        404: errorSchemas.notFound,
      },
    },
    sendMessage: {
      method: 'POST' as const,
      path: '/api/chat/conversations/:id/messages' as const,
      input: z.object({ content: z.string().optional(), audio: z.string().optional() }), // Audio is base64
      responses: {
        200: z.custom<typeof messages.$inferSelect>(), 
      },
    },
    createConversation: {
      method: 'POST' as const,
      path: '/api/chat/conversations' as const,
      input: z.object({ title: z.string() }),
      responses: {
        201: z.custom<typeof conversations.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    },
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
