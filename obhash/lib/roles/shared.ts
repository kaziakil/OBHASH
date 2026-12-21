// Used by both the server and the browser.

/** Roles that have a test. Step 2 of docs/todo.md adds more here, and nothing else needs to change. */
const ROLES_WITH_TEST: ReadonlySet<string> = new Set(["junior-data-analyst"]);
export const hasTest = (roleId: string): boolean => ROLES_WITH_TEST.has(roleId);

/** Shown when a role has no questions yet */
export const NO_TEST_TITLE = "Your test is being prepared";
export const NO_TEST_TEXT = "We haven't written the questions for this role yet. You can still see the skills it needs and update your CV.";

/** The roles shown when nobody has searched yet */
export const MAIN_ROLE_IDS = ["junior-data-analyst", "software-engineer", "data-scientist", "digital-marketing-associate", "customer-support-specialist"] as const;

/** The "Other" role, for learners whose job isn't listed or when the role list fails to load. It has no skills or test.
 *  scripts/seed-roles.mjs adds it to the Role table with this id; keep the two in step. */
export const OTHER_ROLE_ID = "other";
/** The same role kept in code, offered in the role search when the role list fails to load */
export const OTHER_ROLE = { id: OTHER_ROLE_ID, title: "Other", description: "My role isn't listed. Choose a closer role later to see the skills it needs.", hasTest: false } as const;

export const IMPORTANCE_WEIGHT = { core: 3, important: 2, useful: 1 } as const;
