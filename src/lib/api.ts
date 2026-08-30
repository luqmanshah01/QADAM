import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";

/**
 * SHARED API HELPERS
 *
 * Every endpoint answers in the same shape, so the browser never has to guess
 * what came back:
 *
 *   success -> { data: ... }
 *   failure -> { error: "message", fields?: { phone: "..." } }
 */

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

export function fail(message: string, status = 400, fields?: Record<string, string>) {
  return NextResponse.json({ error: message, ...(fields && { fields }) }, { status });
}

/**
 * Reads and checks the JSON a request sent us.
 *
 * Nothing arriving from a browser can be trusted — anyone can send whatever
 * they like to a public URL. Every endpoint therefore validates its input
 * before doing anything with it, no matter what the form on the website does.
 */
export async function parseBody<T>(
  request: Request,
  schema: ZodType<T>,
): Promise<{ data: T; error?: never } | { data?: never; error: ReturnType<typeof fail> }> {
  let raw: unknown;

  try {
    raw = await request.json();
  } catch {
    return { error: fail("Expected a JSON body.") };
  }

  try {
    return { data: schema.parse(raw) };
  } catch (error) {
    if (error instanceof ZodError) {
      // Turn Zod's report into { fieldName: "message" } for the form to show.
      const fields: Record<string, string> = {};
      for (const issue of error.issues) {
        const key = issue.path.join(".") || "form";
        if (!fields[key]) fields[key] = issue.message;
      }
      return { error: fail("Please check the details and try again.", 422, fields) };
    }
    return { error: fail("Could not read that request.") };
  }
}

/**
 * Wraps a handler so an unexpected crash becomes a clean 500 instead of
 * leaking a stack trace — which can expose file paths and table names — to
 * whoever is poking at the endpoint.
 */
export function handler(fn: (request: Request, context: never) => Promise<Response>) {
  return async (request: Request, context: never) => {
    try {
      return await fn(request, context);
    } catch (error) {
      console.error("[api] unhandled error:", error);
      return fail("Something went wrong on our side. Please try again.", 500);
    }
  };
}
