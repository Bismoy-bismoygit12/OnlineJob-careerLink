// The admin panel keeps its own login, so both can be open in one browser.
// There is no address yet while the pages are being built.
const PANEL = globalThis.location?.pathname.startsWith("/admin") ? "careerlink_admin" : "careerlink";
const TOKEN_KEY = `${PANEL}_token`;
const USER_KEY = `${PANEL}_user`;

// True for the browser's "storage" event when another tab logged in or out
export const isSessionChange = ({ key }) => key === null || key === TOKEN_KEY;

export const session = {
  read() {
    try {
      const user = JSON.parse(localStorage.getItem(USER_KEY));
      const belongsHere = (user?.role === "admin") === (PANEL === "careerlink_admin");
      return localStorage.getItem(TOKEN_KEY) && belongsHere ? user : null;
    } catch {
      return null;
    }
  },
  save(token, user) {
    // The token last: other tabs read both as soon as it changes
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    localStorage.setItem(TOKEN_KEY, token);
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

// AuthProvider listens for this when the server says the token no longer works.
export const SESSION_EXPIRED = "careerlink:session-expired";

async function request(method, path, body) {
  const headers = {};
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) headers.Authorization = `Bearer ${token}`;

  const isForm = body instanceof FormData;
  if (body && !isForm) headers["Content-Type"] = "application/json";

  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      body: isForm || !body ? body : JSON.stringify(body),
    });
  } catch {
    throw new Error("Could not reach the server. Check your connection and try again.");
  }

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    // Unless another login has replaced it meanwhile. Without any token, another tab logged out.
    if (response.status === 401 && token === localStorage.getItem(TOKEN_KEY) && !path.startsWith("/auth/")) {
      window.dispatchEvent(new Event(SESSION_EXPIRED));
    }
    throw new Error(data.message || "Something went wrong. Try again.");
  }
  return response;
}

const json = async (...args) => (await request(...args)).json();
// backend/utils/upload.js has the same limit
const MAX_MB = 5;
const upload = async (path, field, file, values = {}) => {
  if (file.size > MAX_MB * 1024 * 1024) throw new Error(`File is larger than ${MAX_MB} MB`);
  const form = new FormData();
  // The server reads the values before the file, so they come first
  for (const [name, value] of Object.entries(values)) form.append(name, value);
  form.append(field, file);
  return json("POST", path, form);
};

export const auth = {
  register: (data) => json("POST", "/auth/register", data),
  resendCode: (ticket) => json("POST", "/auth/register/resend", { ticket }),
  verifyCode: (data) => json("POST", "/auth/register/verify", data),
  forgotPassword: (email) => json("POST", "/auth/forgot-password", { email }),
  resetPassword: (data) => json("POST", "/auth/reset-password", data),
  login: (data) => json("POST", "/auth/login", data),
  adminLogin: (data) => json("POST", "/auth/admin/login", data),
  adminVerify: (data) => json("POST", "/auth/admin/verify", data),
};

// Both answer with a new login for this device, see components/Security.jsx
export const account = {
  changePassword: (data) => json("PUT", "/account/password", data),
  endOtherSessions: () => json("POST", "/account/end-other-sessions"),
};

// Education, skills and experience share the same three calls.
const profileList = (name) => ({
  add: (data) => json("POST", `/student/${name}`, data),
  update: (id, data) => json("PUT", `/student/${name}/${id}`, data),
  remove: (id) => json("DELETE", `/student/${name}/${id}`),
});

export const student = {
  profile: () => json("GET", "/student/profile"),
  savePersonal: (data) => json("PUT", "/student/profile/personal-details", data),
  uploadImage: (file) => upload("/student/profile/image", "profileImage", file),
  education: profileList("education"),
  skills: profileList("skills"),
  experience: profileList("experience"),
  uploadResume: (file) => upload("/student/resume/upload", "resume", file),
  resume: () => json("GET", "/student/resume"),
  saveResume: (draft) => json("PUT", "/student/resume", draft),
  writeResume: (notes) => json("POST", "/student/resume/ai", { notes }),
  useResume: () => json("POST", "/student/resume/use"),
  documents: () => json("GET", "/student/documents"),
  addDocument: (file, values) => upload("/student/documents", "document", file, values),
  deleteDocument: (id) => json("DELETE", `/student/documents/${id}`),
  shareDocuments: (applicationId, documents) => json("PUT", `/student/applications/${applicationId}/documents`, { documents }),
  jobs: (jobType) => json("GET", `/student/jobs${jobType ? `?jobType=${encodeURIComponent(jobType)}` : ""}`),
  apply: (jobId, documents) => json("POST", `/student/jobs/${jobId}/apply`, { documents }),
  applied: () => json("GET", "/student/jobs/applied"),
  notifications: () => json("GET", "/student/notifications"),
  markRead: (id) => json("PUT", `/student/notifications/${id}/read`),
};

export const company = {
  profile: () => json("GET", "/company/profile"),
  saveProfile: (data) => json("PUT", "/company/profile", data),
  uploadLogo: (file) => upload("/company/profile/logo", "logo", file),
  jobs: () => json("GET", "/company/jobs"),
  createJob: (data) => json("POST", "/company/jobs", data),
  updateJob: (id, data) => json("PUT", `/company/jobs/${id}`, data),
  deleteJob: (id) => json("DELETE", `/company/jobs/${id}`),
  applications: () => json("GET", "/company/applications"),
  jobApplications: (jobId) => json("GET", `/company/jobs/${jobId}/applications`),
  studentResume: (studentId) => json("GET", `/company/applications/students/${studentId}/resume`),
  approve: (id) => json("PUT", `/company/applications/${id}/approve`),
  reject: (id) => json("PUT", `/company/applications/${id}/reject`),
  video: () => json("GET", "/company/video"),
  saveInterview: (id, data) => json("PUT", `/company/applications/${id}/interview`, data),
  cancelInterview: (id) => json("DELETE", `/company/applications/${id}/interview`),
};

// The video call, the same for the applicant and the company
export const interviews = {
  get: (applicationId) => json("GET", `/interviews/${applicationId}`),
  join: (applicationId) => json("POST", `/interviews/${applicationId}/join`),
};

export const admin = {
  statistics: () => json("GET", "/admin/statistics"),
  students: () => json("GET", "/admin/students"),
  companies: () => json("GET", "/admin/companies"),
  approveCompany: (id) => json("PUT", `/admin/companies/${id}/approve`),
  rejectCompany: (id) => json("PUT", `/admin/companies/${id}/reject`),
  deleteUser: (id) => json("DELETE", `/admin/users/${id}`),
  email: () => json("GET", "/admin/email"),
  addProvider: (data) => json("POST", "/admin/email", data),
  updateProvider: (id, data) => json("PUT", `/admin/email/${id}`, data),
  activateProvider: (id) => json("PUT", `/admin/email/${id}/activate`),
  testProvider: (id, to) => json("POST", `/admin/email/${id}/test`, { to }),
  deleteProvider: (id) => json("DELETE", `/admin/email/${id}`),
  ai: () => json("GET", "/admin/ai"),
  saveAi: (data) => json("PUT", "/admin/ai", data),
  testAi: () => json("POST", "/admin/ai/test"),
  deleteAi: () => json("DELETE", "/admin/ai"),
  video: () => json("GET", "/admin/video"),
  saveVideo: (data) => json("PUT", "/admin/video", data),
  testVideo: () => json("POST", "/admin/video/test"),
  deleteVideo: () => json("DELETE", "/admin/video"),
};

// Private files need the token, so they are fetched rather than linked to.
const blobUrl = async (path) => URL.createObjectURL(await (await request("GET", path)).blob());
export const fileUrls = {
  resume: (studentId) => blobUrl(`/resumes/${studentId}`),
  resumePreview: () => blobUrl("/student/resume/pdf"),
  document: (id) => blobUrl(`/documents/${id}`),
};
