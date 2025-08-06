# Clinic Management System

A comprehensive clinic management system built with React, TypeScript, and Tailwind CSS.

## Features

### Sessions Management
- **View All Sessions**: Display all sessions from the API
- **Create New Sessions**: Add new sessions with the following fields:
  - Session Number (required)
  - Session Date (required)
  - Session Type (Private/Public)
  - Session Price (required)
  - Description
  - User ID (default: 17)
- **Filter Sessions**: Advanced filtering by:
  - Session Number
  - Session Date
  - Price
  - User Number
  - Session Type
- **Search Sessions**: Quick search by session number or description

### API Integration
The system integrates with the following session-related APIs:

1. **Get All Sessions**
   ```
   GET https://n8n.monises.com/webhook/GetAllSessions
   ```

2. **Create Session**
   ```
   POST https://n8n.monises.com/webhook/Create
   Form Data:
   - SessionNO: string
   - SessionDate: string (Jalali format)
   - SessionType: "PrivateSession" | "PublicSession"
   - SessionPrice: string
   - Desc: string
   - UserID: string
   ```

3. **Filter Sessions**
   ```
   GET https://n8n.monises.com/webhook/GetTheSessions
   Query Parameters:
   - codeNO: string (optional)
   - SessionDate: string (optional)
   - price: string (optional)
   - UserNO: string (optional)
   - SessionType: "PrivateSession" | "PublicSession" (optional)
   ```

## Usage

1. **Adding a New Session**:
   - Click "افزودن جلسه جدید" (Add New Session)
   - Fill in the required fields
   - Click "ذخیره" (Save)

2. **Filtering Sessions**:
   - Click "فیلتر" (Filter) button
   - Set your filter criteria
   - Click "اعمال فیلتر" (Apply Filter)
   - Use "پاک کردن فیلترها" (Clear Filters) to reset

3. **Searching Sessions**:
   - Use the search box to find sessions by number or description

## Technical Details

- **Frontend**: React 18 + TypeScript + Vite
- **Styling**: Tailwind CSS
- **Date Handling**: Jalali calendar support
- **State Management**: React hooks
- **API Integration**: Fetch API with FormData for POST requests

## Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

## Project Structure

```
src/
├── components/
│   ├── Sessions/
│   │   ├── SessionForm.tsx    # Session creation/editing form
│   │   └── SessionList.tsx    # Sessions list with filtering
│   └── ...
├── types/
│   └── index.ts               # TypeScript interfaces
├── utils/
│   ├── api.ts                 # API functions
│   └── dateUtils.ts           # Date utilities
└── ...
``` 