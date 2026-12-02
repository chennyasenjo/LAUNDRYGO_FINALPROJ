// Keep in sync with backend/LaundryGo.Api/Models/RoleIds.cs.
export const ROLE_IDS = Object.freeze({
  customer: 1,
  staff: 2,
  owner: 3,
});

export function roleIdFor(roleCode) {
  return ROLE_IDS[String(roleCode || "").trim().toLowerCase()] ?? null;
}

export function roleCodeFor(roleId) {
  return Object.keys(ROLE_IDS).find((code) => ROLE_IDS[code] === Number(roleId)) || null;
}
