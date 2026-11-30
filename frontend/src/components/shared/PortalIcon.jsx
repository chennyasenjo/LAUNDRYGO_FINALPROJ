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
import { Icon as AdminIcon, getServicePicture, ServiceThumb } from '../../pages/admin/AdminUI';

// Shared exports include both the icon component and service helpers.
export function Icon(props) {
  return <AdminIcon {...props} scale={1} />;
}

// eslint-disable-next-line react-refresh/only-export-components
export { getServicePicture, ServiceThumb };
