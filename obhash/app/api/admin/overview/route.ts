import { adminReply, adminRoute } from "@/lib/admin/access";
import { overview } from "@/lib/admin/overview";

export const GET = (req: Request) => adminRoute(req, async () => adminReply(await overview()));
