
const API_URL =
    process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

async function handleResponse(response: Response) {
    const data = await response.json().catch(() => null);

    if (!response.ok) {
        throw new Error(
            data?.message ??
            data?.error ??
            `Request failed with status ${response.status}`
        );
    }

    return data;
}

export async function startResearch(
    request: Record<string, unknown>
) {
    const response = await fetch(`${API_URL}/api/scout`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(request),
    });

    return handleResponse(response);
}

export async function resumeResearch(
    requestId: string,
    answers: Record<string, unknown>
) {
    const response = await fetch(
        `${API_URL}/api/scout/${requestId}/resume`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ answers }),
        }
    );

    return handleResponse(response);
}
