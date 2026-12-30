
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";
import { APIError } from "better-auth/api";

import { getDb, getMongoClient } from "./db.js";

const db = await getDb();
const mongoClient = await getMongoClient();

const ALLOWED_SIGNUP_ROLES = ["customer", "vendor"];

// Backend URL
const baseURL = (
  process.env.BETTER_AUTH_URL ||
  "https://bechedaw-two.vercel.app"
).trim().replace(/\/+$/, "");

// Frontend URL
const clientURL = (
  process.env.CLIENT_URL ||
  "https://bechedaw-v69h.vercel.app"
).trim().replace(/\/+$/, "");

// Allowed Frontend Origins
const trustedOrigins = [
  clientURL,

  "https://bechedaw-v69h.vercel.app",
  "http://localhost:3000",
];

export const auth = betterAuth({
  secret: process.env.BETTER_AUTH_SECRET,

  baseURL,

  trustedOrigins,

  database: mongodbAdapter(
    db,
    process.env.MONGODB_USE_TRANSACTIONS === "true"
      ? { client: mongoClient }
      : undefined
  ),

  advanced: {
  database: {
    joins: false,
  },
  defaultCookieAttributes: {
    sameSite: "none",
    secure: true,
    httpOnly: true,
  },
},

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },

  plugins: [
    jwt(),
  ],

  user: {
    modelName: "users",

    additionalFields: {
      role: {
        type: ALLOWED_SIGNUP_ROLES,
        required: false,
        defaultValue: "customer",
        input: true,
      },

      isBlocked: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },

      subscriptionPlan: {
        type: "string",
        required: false,
        defaultValue: "free",
        input: false,
      },

      subscriptionExpiresAt: {
        type: "date",
        required: false,
        input: false,
      },
    },
  },

  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          if (
            user.role &&
            !ALLOWED_SIGNUP_ROLES.includes(user.role)
          ) {
            throw new APIError("BAD_REQUEST", {
              message:
                "Invalid role. Only customer or vendor is allowed on signup.",
            });
          }

          return {
            data: {
              ...user,
              role: user.role ?? "customer",
              isBlocked: false,
              subscriptionPlan: "free",
              subscriptionExpiresAt: null,
            },
          };
        },
      },
    },
  },
});
