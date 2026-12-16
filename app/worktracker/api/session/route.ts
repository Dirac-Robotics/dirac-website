import { api, challenge, login, logout } from "@/lib/worktracker/service";
export const dynamic = "force-dynamic";
export const GET = () => api(challenge);
export const POST = (request: Request) => api(() => login(request));
export const DELETE = (request: Request) => api(() => logout(request));
