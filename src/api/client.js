const RAW_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";
const BASE_URL = RAW_BASE_URL.replace(/\/+$/, "");

function parseDetailError(payload, status) {
  if (payload && typeof payload === "object" && "detail" in payload) {
    const { detail } = payload;
    if (typeof detail === "string" && detail.trim()) {
      return detail;
    }
    if (Array.isArray(detail)) {
      return detail
        .map((entry) => {
          if (typeof entry === "string") return entry;
          if (entry && typeof entry.msg === "string") return entry.msg;
          return JSON.stringify(entry);
        })
        .join("; ");
    }
    if (detail != null) {
      return JSON.stringify(detail);
    }
  }
  return `Request failed with status ${status}`;
}

async function apiRequest(path, { method = "GET", body, token } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
  } catch (networkErr) {
    throw new Error(
      networkErr?.message || "Network error: unable to reach BriefReady API."
    );
  }

  let payload = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  } else {
    const text = await response.text();
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = { detail: text };
      }
    }
  }

  if (!response.ok) {
    throw new Error(parseDetailError(payload, response.status));
  }

  return payload;
}

// AUTH (no Bearer header)
export function registerUser(email, password) {
  return apiRequest("/auth/register", {
    method: "POST",
    body: { email, password }
  });
}

export function loginUser(email, password) {
  return apiRequest("/auth/login", {
    method: "POST",
    body: { email, password }
  });
}

// NO LOGIN NEEDED (no Bearer header)
export function analyzeRequest(request) {
  return apiRequest("/analyze", {
    method: "POST",
    body: { request }
  });
}

export function checkLoopholes(request, points) {
  return apiRequest("/loophole", {
    method: "POST",
    body: { request, points }
  });
}

export function resolvePoint(point, answer) {
  return apiRequest("/resolve", {
    method: "POST",
    body: { point, answer }
  });
}

// LOGIN NEEDED (Bearer token sent)
export function listProjects(token) {
  return apiRequest("/projects", {
    method: "GET",
    token
  });
}

export function createProject(token, title, data) {
  return apiRequest("/projects", {
    method: "POST",
    body: { title, data },
    token
  });
}

export function getProject(token, id) {
  return apiRequest(`/projects/${id}`, {
    method: "GET",
    token
  });
}

export function updateProject(token, id, title, data) {
  return apiRequest(`/projects/${id}`, {
    method: "PUT",
    body: { title, data },
    token
  });
}

export function deleteProject(token, id) {
  return apiRequest(`/projects/${id}`, {
    method: "DELETE",
    token
  });
}

export function runDeliveryCheck(token, items, notes, images) {
  return apiRequest("/delivery-check", {
    method: "POST",
    body: { items, notes, images },
    token
  });
}
