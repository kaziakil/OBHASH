import { adminReply, adminRoute } from "@/lib/admin/access";
import { listLog } from "@/lib/admin/log";
import { pageOf } from "@/lib/admin/shared";

export const GET = (req: Request) => adminRoute(req, async () => adminReply(await listLog(pageOf(req))));
