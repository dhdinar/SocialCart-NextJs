export async function GET(request) {
  const authHeader = request.headers.get("Authorization");

  const response = await fetch("http://localhost:8080/api/user", {
    method: "GET",
    headers: {
      ...(authHeader ? { Authorization: authHeader } : {}),
    },
  });

  const data = await response.json();
  return Response.json(data, { status: response.status });
}
