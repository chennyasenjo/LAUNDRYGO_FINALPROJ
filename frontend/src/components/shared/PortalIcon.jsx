/**
 * PortalIcon.jsx
 * Re-exports the picture-based Icon, getServicePicture, and ServiceThumb
 * from AdminUI so all three portals (admin, staff, customer) can import
 * from one stable path without duplicating the icon map.
 *
 * Usage:
 *   import { Icon, ServiceThumb, getServicePicture } from '../../components/shared/PortalIcon';
 *
 * Visual-only file. No logic, routes, or data changed.
 */
export { Icon, getServicePicture, ServiceThumb } from '../../pages/admin/AdminUI';
