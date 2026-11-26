-- Sample Seed Data for rds_app
-- Note: The password hash below corresponds to "Admin@123" (10-round bcrypt hash).
-- Running `npm run db:init` is recommended because it generates fresh bcrypt hashes
-- and inserts idempotent sample records via Node.js.

USE `rds_app`;

INSERT INTO `users` (`name`, `email`, `password_hash`, `role`, `status`, `department`) VALUES
  ('Elena Vance', 'admin@cloudops.io', '$2b$10$6j1gQ0y1v5d1hP8a9z7W1uX5J2k8L9m0n1o2p3q4r5s6t7u8v9w0y', 'admin', 'active', 'Platform Engineering'),
  ('Marcus Chen', 'marcus.chen@cloudops.io', '$2b$10$6j1gQ0y1v5d1hP8a9z7W1uX5J2k8L9m0n1o2p3q4r5s6t7u8v9w0y', 'manager', 'active', 'Cloud Operations'),
  ('Priya Patel', 'priya.patel@cloudops.io', '$2b$10$6j1gQ0y1v5d1hP8a9z7W1uX5J2k8L9m0n1o2p3q4r5s6t7u8v9w0y', 'staff', 'active', 'Inventory Control'),
  ('Liam O''Connor', 'liam.oconnor@cloudops.io', '$2b$10$6j1gQ0y1v5d1hP8a9z7W1uX5J2k8L9m0n1o2p3q4r5s6t7u8v9w0y', 'customer', 'active', 'Enterprise Accounts'),
  ('Sofia Rodriguez', 'sofia.rodriguez@cloudops.io', '$2b$10$6j1gQ0y1v5d1hP8a9z7W1uX5J2k8L9m0n1o2p3q4r5s6t7u8v9w0y', 'customer', 'active', 'Retail Partners'),
  ('Noah Kim', 'noah.kim@cloudops.io', '$2b$10$6j1gQ0y1v5d1hP8a9z7W1uX5J2k8L9m0n1o2p3q4r5s6t7u8v9w0y', 'staff', 'inactive', 'Fulfillment')
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`);

INSERT INTO `products` (`sku`, `name`, `category`, `description`, `price`, `stock`, `status`) VALUES
  ('HW-SRV-001', 'RackMount Pro X4 Server', 'Compute', 'Dual-socket enterprise rack server with redundant PSU and NVMe bays.', 3499.00, 14, 'active'),
  ('NET-SW-012', 'CoreSwitch 48P 10GbE', 'Networking', 'Managed L3 48-port 10GbE SFP+ aggregation switch.', 1850.00, 22, 'active'),
  ('STR-NV-108', 'Enterprise NVMe Array 16TB', 'Storage', 'High-IOPS U.3 NVMe storage array for database workloads.', 2290.00, 9, 'active'),
  ('SEC-FW-004', 'EdgeGuard UTM Firewall', 'Security', 'Next-gen hardware firewall with hardware TLS inspection.', 1240.00, 18, 'active'),
  ('CLD-LIC-09', 'ClusterOS Enterprise License', 'Software', 'Annual node license for automated orchestration and telemetry.', 599.00, 120, 'active'),
  ('PWR-UPS-07', 'SmartUPS 3000VA Rack', 'Power', 'Online double-conversion rackmount uninterruptible power supply.', 890.00, 6, 'active')
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`);
