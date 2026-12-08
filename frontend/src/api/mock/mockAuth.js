import { getStoredToken } from "../client";
import {
  loadMockDb,
  makeMockError,
  mockDelay,
  nextMockId,
  saveMockDb,
} from "./mockDb";

export function requireMockUser(db, expectedRole = null) {
  const token = getStoredToken();
  if (!token || !db.tokens[token]) {
    throw makeMockError(401, "Authentication credentials were not provided.");
  }
  const userId = db.tokens[token];
  const user = db.users.find((u) => u.id === userId);
  if (!user) {
    throw makeMockError(401, "Invalid token.");
  }
  if (expectedRole && user.role !== expectedRole) {
    throw makeMockError(403, `Only ${expectedRole}s can access this resource.`);
  }
  return user;
}

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar || null,
    email_verified: user.email_verified !== false,
  };
}

export async function mockRegister({ name, email, password, role }) {
  await mockDelay();
  const db = loadMockDb();
  const normalizedEmail = String(email || "")
    .trim()
    .toLowerCase();

  if (!name?.trim()) {
    throw makeMockError(400, "Validation error", {
      name: ["Name is required."],
    });
  }
  if (!normalizedEmail) {
    throw makeMockError(400, "Validation error", {
      email: ["Email is required."],
    });
  }
  if (!password || password.length < 6) {
    throw makeMockError(400, "Validation error", {
      password: ["Password must be at least 6 characters."],
    });
  }
  if (!["student", "teacher"].includes(role)) {
    throw makeMockError(400, "Validation error", {
      role: ["Role must be student or teacher."],
    });
  }
  if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    throw makeMockError(400, "An account with this email already exists.", {
      email: ["A user with this email already exists."],
    });
  }

  const newUser = {
    id: nextMockId(db),
    name: name.trim(),
    email: normalizedEmail,
    password,
    role,
    email_verified: false,
  };
  const token = `mock-token-${newUser.id}-${Date.now()}`;
  db.users.push(newUser);
  db.tokens[token] = newUser.id;
  saveMockDb(db);

  return { detail: "Check your email for a verification link." };
}

export async function mockLogin({ email, password }) {
  await mockDelay();
  const db = loadMockDb();
  const normalizedEmail = String(email || "")
    .trim()
    .toLowerCase();
  const user = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);

  if (!user || user.password !== password) {
    throw makeMockError(400, "Invalid email or password.");
  }

  if (user.email_verified === false) {
    const error = makeMockError(
      403,
      "Please verify your email before logging in.",
    );
    error.code = "email_not_verified";
    throw error;
  }

  const token = `mock-token-${user.id}-${Date.now()}`;
  db.tokens[token] = user.id;
  saveMockDb(db);

  return { token, user: sanitizeUser(user) };
}

export async function mockLogout() {
  await mockDelay(80);
  const db = loadMockDb();
  const token = getStoredToken();
  if (token && db.tokens[token]) {
    delete db.tokens[token];
    saveMockDb(db);
  }
  return { detail: "Successfully logged out." };
}

export async function mockGetMe() {
  await mockDelay(80);
  const db = loadMockDb();
  const user = requireMockUser(db);
  return sanitizeUser(user);
}
