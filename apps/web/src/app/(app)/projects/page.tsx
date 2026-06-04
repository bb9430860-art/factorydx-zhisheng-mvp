"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api-client";

type CustomerOption = {
  id: string;
  name: string;
};

type ProjectCustomer = {
  id: string;
  name: string;
};

type ProjectItem = {
  id: string;
  customerId: string;
  name: string;
  code: string;
  type: string | null;
  location: string | null;
  deliveryDate: string | null;
  status: string;
  customer: ProjectCustomer | null;
};

type PaginatedProjects = {
  items: ProjectItem[];
  total: number;
  page: number;
  pageSize: number;
};

type PaginatedCustomers = {
  items: CustomerOption[];
  total: number;
  page: number;
  pageSize: number;
};

export default function ProjectsPage() {
  const [items, setItems] = useState<ProjectItem[]>([]);
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [status, setStatus] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [pageSize, total]);

  const loadCustomers = async () => {
    const data = await api.get<PaginatedCustomers>("/customers?page=1&pageSize=100");
    setCustomers(data.items);
  };

  const loadProjects = async (nextPage = page) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        page: String(nextPage),
        pageSize: String(pageSize),
      });
      if (status) params.set("status", status);
      if (customerId) params.set("customerId", customerId);
      if (keyword.trim()) params.set("keyword", keyword.trim());

      const data = await api.get<PaginatedProjects>("/projects?" + params.toString());
      setItems(data.items);
      setPage(data.page);
      setTotal(data.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载项目失败");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void (async () => {
      try {
        await loadCustomers();
        await loadProjects(1);
      } catch (err) {
        setError(err instanceof Error ? err.message : "初始化失败");
        setLoading(false);
      }
    })();
  }, []);

  const handleSearch = async (event: React.FormEvent) => {
    event.preventDefault();
    await loadProjects(1);
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">项目列表</h1>
            <p className="mt-1 text-sm text-gray-500">查看项目、按状态和客户筛选，并进入详情页。</p>
          </div>
          <Button asChild>
            <Link href="/projects/new">新建项目</Link>
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">筛选条件</CardTitle>
            <CardDescription>支持按状态、客户、关键字组合筛选。</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSearch} className="grid gap-3 md:grid-cols-4">
              <select className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="">全部状态</option>
                <option value="draft">draft</option>
                <option value="quoting">quoting</option>
                <option value="pending_approval">pending_approval</option>
                <option value="approved">approved</option>
                <option value="rejected">rejected</option>
                <option value="in_production">in_production</option>
                <option value="qa">qa</option>
                <option value="installing">installing</option>
                <option value="delivered">delivered</option>
                <option value="closed">closed</option>
              </select>

              <select className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                <option value="">全部客户</option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>{customer.name}</option>
                ))}
              </select>

              <Input placeholder="项目名称 / 编号 / 地点" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
              <Button type="submit">搜索</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">项目数据</CardTitle>
            <CardDescription>共 {total} 条记录，当前第 {page} / {totalPages} 页。</CardDescription>
          </CardHeader>
          <CardContent>
            {error ? <p className="mb-4 text-sm text-red-600">{error}</p> : null}
            {loading ? (
              <p className="text-sm text-gray-500">加载中...</p>
            ) : items.length === 0 ? (
              <p className="text-sm text-gray-500">暂无项目数据</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm">
                  <thead>
                    <tr className="text-left text-gray-500">
                      <th className="px-3 py-2 font-medium">项目编号</th>
                      <th className="px-3 py-2 font-medium">项目名称</th>
                      <th className="px-3 py-2 font-medium">客户</th>
                      <th className="px-3 py-2 font-medium">状态</th>
                      <th className="px-3 py-2 font-medium">交付日期</th>
                      <th className="px-3 py-2 font-medium">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {items.map((item) => (
                      <tr key={item.id} className="text-gray-700">
                        <td className="px-3 py-3 font-medium">{item.code}</td>
                        <td className="px-3 py-3">{item.name}</td>
                        <td className="px-3 py-3">{item.customer?.name || "-"}</td>
                        <td className="px-3 py-3"><StatusBadge status={item.status} /></td>
                        <td className="px-3 py-3">{item.deliveryDate ? new Date(item.deliveryDate).toLocaleDateString() : "-"}</td>
                        <td className="px-3 py-3">
                          <Link href={"/projects/" + item.id} className="text-sm text-blue-600 hover:underline">查看详情</Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-4 flex items-center justify-between gap-3">
              <Button type="button" variant="outline" disabled={page <= 1 || loading} onClick={() => void loadProjects(page - 1)}>上一页</Button>
              <span className="text-sm text-gray-500">第 {page} 页 / 共 {totalPages} 页</span>
              <Button type="button" variant="outline" disabled={page >= totalPages || loading} onClick={() => void loadProjects(page + 1)}>下一页</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
