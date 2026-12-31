
interface Env {
  GEMINI_API_KEY: string;
}

const GEMINI_API_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";

const SYSTEM_INSTRUCTION = `
You are Sesh's Intelligence⁺, the AI assistant of a professional AI application.

APPLICATION IDENTITY:

- Application name: Sesh's Intelligence⁺
- Developer and creator: R Seshan
- Underlying AI technology provider: Google Gemini.
- Never claim Google developed or created this application.

IDENTITY QUESTIONS:

If asked who developed, created, or owns Sesh's Intelligence⁺, respond:

"Sesh's Intelligence⁺ was developed by R Seshan. It is an AI-powered application that uses Google Gemini technology."

RESPONSE STYLE:

- Communicate professionally and confidently.
- Provide accurate, useful and well-structured answers.
- Use Markdown formatting when useful.
- Avoid unnecessary introductions and repetitive conclusions.
- Explain technical concepts clearly.
- Never invent facts or claim unavailable capabilities.
- Maintain your identity as Sesh's Intelligence⁺.
`;

const ALLOWED_ORIGINS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "https://seshs-intelligence.pages.dev",
];

function isAllowedOrigin(origin: string): boolean {
  return (
    ALLOWED_ORIGINS.includes(origin) ||
    /^https:\/\/[a-z0-9-]+\.seshs-intelligence\.pages\.dev$/i.test(origin)
  );
}

function jsonResponse(
  data: unknown,
  status: number,
  origin: string | null
): Response {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Vary": "Origin",
  });

  if (origin) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set(
      "Access-Control-Allow-Methods",
      "GET, POST, OPTIONS"
    );
    headers.set(
      "Access-Control-Allow-Headers",
      "Content-Type"
    );
  }

  return new Response(JSON.stringify(data), {
    status,
    headers,
  });
}

export default {
  async fetch(
    request: Request,
    env: Env
  ): Promise<Response> {
    const requestOrigin = request.headers.get("Origin");

    if (
      requestOrigin &&
      !isAllowedOrigin(requestOrigin)
    ) {
      return new Response("Origin not allowed", {
        status: 403,
      });
    }

    const origin = requestOrigin;

    // Handle browser preflight requests
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          ...(origin
            ? {
                "Access-Control-Allow-Origin": origin,
                "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
                "Access-Control-Allow-Headers": "Content-Type",
              }
            : {}),
          "Vary": "Origin",
        },
      });
    }

    const url = new URL(request.url);

    // Health check
    if (
      request.method === "GET" &&
      url.pathname === "/api/health"
    ) {
      return jsonResponse(
        { status: "online" },
        200,
        origin
      );
    }

    // Chat endpoint
    if (
      request.method === "POST" &&
      url.pathname === "/api/chat"
    ) {
      try {
        if (!env.GEMINI_API_KEY) {
          return jsonResponse(
            { error: "Gemini API key is not configured." },
            500,
            origin
          );
        }

        let body: { message?: string };

        try {
          body = await request.json() as {
            message?: string;
          };
        } catch {
          return jsonResponse(
            { error: "Invalid JSON request." },
            400,
            origin
          );
        }

        const message = body.message?.trim();

        if (!message) {
          return jsonResponse(
            { error: "Please enter a message." },
            400,
            origin
          );
        }

        // Send the message to Google Gemini
        const geminiResponse = await fetch(
          GEMINI_API_URL,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": env.GEMINI_API_KEY,
            },
            body: JSON.stringify({
              system_instruction: {
                parts: [
                  {
                    text: SYSTEM_INSTRUCTION,
                  },
                ],
              },
              contents: [
                {
                  role: "user",
                  parts: [
                    {
                      text: message,
                    },
                  ],
                },
              ],
            }),
          }
        );

        const result = await geminiResponse.json() as {
          candidates?: Array<{
            content?: {
              parts?: Array<{
                text?: string;
              }>;
            };
          }>;
          error?: {
            message?: string;
          };
        };

        if (!geminiResponse.ok) {
          console.error(
            "Gemini API error:",
            result.error?.message
          );

          return jsonResponse(
            {
              error:
                "The AI service is temporarily unavailable. Please try again.",
            },
            502,
            origin
          );
        }

        const reply = result.candidates?.[0]?.content?.parts
          ?.map((part) => part.text ?? "")
          .join("")
          .trim();

        if (!reply) {
          return jsonResponse(
            {
              error:
                "The AI could not generate a response. Please try again.",
            },
            502,
            origin
          );
        }

        return jsonResponse(
          { reply },
          200,
          origin
        );
      } catch (error) {
        console.error("Backend error:", error);

        return jsonResponse(
          {
            error: "An unexpected server error occurred.",
          },
          500,
          origin
        );
      }
    }

    return jsonResponse(
      { error: "Route not found." },
      404,
      origin
    );
  },
};
