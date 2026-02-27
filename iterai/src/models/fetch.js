export const verifyTitle = async (title) => {
    console.log(`[FastAPI] Starting verification request for title: "${title}"`);
    try {
        const url = 'https://officer-exposed-carolina-cocktail.trycloudflare.com/verify'; // Added port :8000 to reach FastAPI correctly
        console.log(`[FastAPI] POST request to: ${url}`);

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ title }),
        });

        console.log(`[FastAPI] Response received with status: ${response.status} ${response.statusText}`);

        if (!response.ok) {
            // Attempt to read the error body
            const errorText = await response.text();
            console.error(`[FastAPI] Server Error Response Body:`, errorText);
            throw new Error(`Server responded with status: ${response.status}, body: ${errorText}`);
        }

        const data = await response.json();
        console.log(`[FastAPI] Successful response data parsed:`, data);
        return data;

    } catch (error) {
        console.error("[FastAPI] Catch Block - Verification API Error Details:", error);
        if (error.name === 'TypeError') {
            console.error("[FastAPI] This is likely a network error or CORS issue. (TypeError: Failed to fetch)");
        }

        // Professional fallback data in case of connection or server errors
        return {
            status: "error",
            verification_probability: 0,
            similarity_percentage: 0,
            is_rejected: true,
            rejection_reasons: [
                "Unable to reach the verification server.",
                "Please check your internet connection or try again later."
            ],
            feedback: "Service Unavailable"
        };
    }
};
