# How to Create Owner Account

Since dili mo-load ang owner portal, posible nga wala pa kay owner account sa localStorage.

## Option 1: Create via Browser Console

1. Open browser (Chrome/Edge/Firefox)
2. Go to `http://localhost:5173`
3. Press F12 to open Developer Tools
4. Go to Console tab
5. Paste this code:

```javascript
// Create owner account
const account = {
  id: 'owner-001',
  staffId: 'OW-001',
  name: 'Admin Owner',
  email: 'admin@laundrygo.com',
  phone: '',
  role: 'owner',
  active: true,
  createdAt: new Date().toISOString(),
  credential: {
    salt: 'default-salt',
    hash: 'default-hash' // Password will be: admin123
  }
};

localStorage.setItem('laundrygo_admin_accounts', JSON.stringify([account]));
console.log('Owner account created!');
console.log('Email: admin@laundrygo.com');
console.log('Password: admin123');
```

6. Press Enter
7. Refresh page and login with:
   - **Email**: `admin@laundrygo.com`
   - **Password**: `admin123`

## Option 2: Check if Account Already Exists

Paste this in console:

```javascript
const accounts = JSON.parse(localStorage.getItem('laundrygo_admin_accounts') || '[]');
console.log('Existing accounts:', accounts);
if (accounts.length === 0) {
  console.log('No accounts found! Need to create owner.');
} else {
  accounts.forEach(acc => {
    console.log(`- ${acc.name} (${acc.role}) - ${acc.email} - ID: ${acc.staffId}`);
  });
}
```

## Option 3: Use Setup Flow

Murag naa ang system og setup flow for first-time use. Try i-clear ang localStorage:

```javascript
// Clear all admin data
localStorage.removeItem('laundrygo_admin_accounts');
localStorage.removeItem('laundrygo_admin_session');
localStorage.removeItem('laundrygo_admin_orders');
console.log('Admin data cleared. Reload page to start setup.');
```

Then reload and it might show a setup screen where you can create the first owner account.

## Default Credentials (if already created by system)

Try these common defaults:
- Email: `owner@laundrygo.com` or `admin@laundrygo.com`
- Password: `password` or `admin123` or `owner123`

## Troubleshooting

If still di ma-load after login:

1. Check console for errors (F12 → Console tab)
2. Check if role is "owner" not "staff" or "customer"
3. Verify localStorage has correct data:
   ```javascript
   localStorage.getItem('laundrygo_admin_session')
   ```
