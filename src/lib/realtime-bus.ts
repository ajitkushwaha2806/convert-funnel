export type RealtimeEventType =
  | "EMPLOYEE_ONLINE"
  | "EMPLOYEE_BUSY"
  | "EMPLOYEE_OFFLINE"
  | "LEAD_CREATED"
  | "LEAD_ASSIGNED"
  | "LEAD_UPDATED"
  | "LEAD_RETURNED"
  | "LEAD_CONNECTED"
  | "LEAD_CALL_UPDATED"
  | "PAYMENT_RECEIVED"
  | "QUEUE_UPDATED";

interface SocketEmitterLike {
  to: (room: string) => {
    emit: (event: string, payload: unknown) => void;
  };
}

function getIO(): SocketEmitterLike | undefined {
  return (globalThis as unknown as { __leadioSocketIO?: SocketEmitterLike })
    .__leadioSocketIO;
}

/**
 * Broadcasts a real-time event to all connected clients in an organisation room.
 */
export function emitOrgRealtimeEvent(
  organisationId: string | undefined,
  event: RealtimeEventType,
  payload: Record<string, unknown> = {}
) {
  if (!organisationId) return;
  const io = getIO();
  if (!io) return;
  io.to(`org:${organisationId}`).emit(event, {
    event,
    organisationId,
    timestamp: new Date().toISOString(),
    ...payload,
  });
}

/**
 * Sends a targeted real-time event to a specific employee's member room.
 */
export function emitMemberRealtimeEvent(
  memberId: string | undefined,
  event: RealtimeEventType,
  payload: Record<string, unknown> = {}
) {
  if (!memberId) return;
  const io = getIO();
  if (!io) return;
  io.to(`member:${memberId}`).emit(event, {
    event,
    memberId,
    timestamp: new Date().toISOString(),
    ...payload,
  });
}
