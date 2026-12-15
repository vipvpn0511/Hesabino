-- Track delivery per paired device. A device ACK must not hide a transaction from another device.
CREATE TABLE IF NOT EXISTS approved_device_acks (
  approved_id TEXT NOT NULL,
  device_id TEXT NOT NULL,
  acked_at TEXT NOT NULL,
  PRIMARY KEY (approved_id, device_id),
  FOREIGN KEY (approved_id) REFERENCES approved(id) ON DELETE CASCADE,
  FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_approved_device_acks_device ON approved_device_acks(device_id, acked_at);
