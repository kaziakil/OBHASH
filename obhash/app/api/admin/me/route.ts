import { adminReply, adminRoute } from "@/lib/admin/access";

export const GET = (req: Request) => adminRoute(req, async (admin) => adminReply({ email: admin.email }));
