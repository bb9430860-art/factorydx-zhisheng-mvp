import './globals.css';
import type { Metadata } from 'next';
import { ClientAuthProvider } from './client-auth-provider';

export const metadata: Metadata = {
  title: 'FactoryDX MVP',
  description: '至胜标识项目生产交付管理系统 MVP',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <ClientAuthProvider>{children}</ClientAuthProvider>
      </body>
    </html>
  );
}
