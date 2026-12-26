import { adminReply, adminRoute } from "@/lib/admin/access";
import { listMessages } from "@/lib/admin/messages";
import { pageOf } from "@/lib/admin/shared";

export const GET = (req: Request) => adminRoute(req, async () => adminReply(await listMessages(pageOf(req))));
