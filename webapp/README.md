# Customer Management Dashboard

A modern Vietnamese customer management dashboard built with Next.js, React Query, and Supabase.

## Features

- 🔐 Authentication with Supabase
- 👥 Customer management with search and filtering
- 📊 Customer analytics and statistics
- 🎨 Modern responsive UI with Tailwind CSS
- 🔄 Real-time data with React Query
- 📱 Mobile-friendly design

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Supabase account (optional, fallback data available)

### Installation

1. Clone the repository:
\`\`\`bash
git clone <your-repo-url>
cd customer-management-dashboard
\`\`\`

2. Install dependencies:
\`\`\`bash
npm install
# or
yarn install
\`\`\`

3. Set up environment variables:
\`\`\`bash
cp .env.local.example .env.local
\`\`\`

4. Configure your environment variables in `.env.local`:
   - Set `API_BASE_URL` cho host dev, thường là `http://localhost:8080`
   - Dùng `.env.docker.local` cho Docker local và `.env.vps` cho deploy

5. Run the development server:
\`\`\`bash
npm run dev
# or
yarn dev
\`\`\`

6. Open [http://localhost:3000](http://localhost:3000) in your browser.

### Docker Dev With Hot Reload

Nếu muốn chạy giống `yarn dev` nhưng trong Docker:

\`\`\`bash
cd webapp
docker compose -f docker-compose.dev.yml up --build
\`\`\`

Hoặc dùng shortcut:

\`\`\`bash
make docker-dev
\`\`\`

Container mount toàn bộ source code vào `/app`, nên khi bạn sửa file thì Next.js sẽ hot reload ngay, không cần build lại image mỗi lần. App vẫn dùng `.env.local` như khi chạy dev trên máy.

Nếu cổng `3000` đang bị container local stack giữ sẵn, có thể chạy dev ở cổng khác:

\`\`\`bash
WEB_PORT=3001 make docker-dev
\`\`\`

### Default Login Credentials

- Email: `admin@gmail.com`
- Password: `123456`

## Project Structure

\`\`\`
├── app/                    # Next.js app directory
│   ├── auth/              # Authentication pages
│   ├── globals.css        # Global styles
│   ├── layout.tsx         # Root layout
│   └── page.tsx           # Home page
├── components/            # React components
│   ├── customer-dashboard.tsx
│   └── login-screen.tsx
├── hooks/                 # Custom React hooks
│   └── useCustomers.ts
├── lib/                   # Utility libraries
│   ├── api/              # API services
└── scripts/              # Database scripts
\`\`\`

## Configuration

### Supabase Setup (Optional)

1. Create a new Supabase project
2. Run the SQL scripts in the `scripts/` folder
3. Update your `.env.local` nếu cần đổi API/auth settings

### API Configuration

The app supports both external API and fallback mock data:

- Fallback: Automatic mock data when API is unavailable

## Building for Production

\`\`\`bash
npm run build
npm start
\`\`\`

## Technologies Used

- **Next.js 14** - React framework
- **React Query** - Data fetching and caching
- **Supabase** - Authentication and database
- **Tailwind CSS** - Styling
- **TypeScript** - Type safety
- **Lucide React** - Icons

## License

MIT License
