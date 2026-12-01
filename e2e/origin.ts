/**
 * Where the preview server listens: 4174 for the gate and 4175 for the audit,
 * unless E2E_PORT says otherwise (2026-12-01). An unattended DevHub job sets it
 * to a free port, so its run never trusts a preview already up on 4174
 * (`reuseExistingServer`) or fights another suite for it. The audit keeps its
 * one-port gap from the gate either way, so both can still run side by side.
 */
const fromEnv = Number(process.env['E2E_PORT']) || 0;

export const E2E_PORT = fromEnv || 4174;
export const AUDIT_PORT = fromEnv ? fromEnv + 1 : 4175;
export const ORIGIN = `http://localhost:${E2E_PORT}`;
export const AUDIT_ORIGIN = `http://localhost:${AUDIT_PORT}`;
