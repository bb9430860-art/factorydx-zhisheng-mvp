"use client";

import { useEffect, useMemo, useState } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api-client";

type Customer = {
  id: string;
  name: string;
  contactPerson: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  source: string | null;
  type: string | null;
};

type CustomerListResponse = {
  items: Customer[];
  total: number;
  page: number;
  pageSize: number;
};

type CustomerFormState = {
  name: string;
  contactPerson: string;
  contactPhone: string;
  contactEmail: string;
  source: string;
  type: string;
};

const initialFormState: CustomerFormState = {
  name: "",
  contactPerson: "",
  contactPhone: "",
  contactEmail: "",
  source: "",
  type: "",
};

export default function CustomersPage() {
  const [items, setItems] = useState<Customer[]>([]);
  const [keywordInput, setKeywordInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<CustomerFormState>(initialFormState);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [pageSize, total]);

  const loadCustomers = async (nextPage = page, nextKeyword = keyword) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        page: String(nextPage),
        pageSize: String(pageSize),
      });
      if (nextKeyword.trim()) {
        params.set("keyword", nextKeyword.trim());
      }
      const data = await api.get<CustomerListResponse>("/customers?" + params.toString());
      setItems(data.items);
      setTotal(data.total);
      setPage(data.page);
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载客户失败");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCustomers(1, "");
  }, []);

  const handleSearch = async (event: React.FormEvent) => {
    event.preventDefault();
    setKeyword(keywordInput);
    await loadCustomers(1, keywordInput);
  };

  const handleCreateCustomer = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim()) {
      setError("客户名称不能为空");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      await api.post("/customers", {
        name: form.name.trim(),
        contactPerson: form.contactPerson.trim() || undefined,
        contactPhone: form.contactPhone.trim() || undefined,
        contactEmail: form.contactEmail.trim() || undefined,
        source: form.source.trim() || undefined,
        type: form.type.trim() || undefined,
      });
      setForm(initialFormState);
      await loadCustomers(1, keyword);
    } catch (err) {
      setError(err instanceof Error ? err.message : "创建客户失败");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">客户列表</h1>
          <p className="mt-1 text-sm text-gray-500">查看客户、搜索客户，并快速新增客户。</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">搜索客户</CardTitle>
            <CardDescription>支持按客户名称、联系人、联系电话检索。</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
              <Input
                placeholder="请输入客户名称 / 联系人 / 联系电话"
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
              />
              <Button type="submit">搜索</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">新增客户</CardTitle>
            <CardDescription>使用 Day 4A Customers API 直接创建客户。</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateCustomer} className="grid gap-3 md:grid-cols-2">
              <Input placeholder="客户名称 *" value={form.name} onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))} />
              <Input placeholder="联系人" value={form.contactPerson} onChange={(e) => setForm((prev) => ({ ...prev, contactPerson: e.target.value }))} />
              <Input placeholder="联系电话" value={form.contactPhone} onChange={(e) => setForm((prev) => ({ ...prev, contactPhone: e.target.value }))} />
              <Input placeholder="联系邮箱" value={form.contactEmail} onChange={(e) => setForm((prev) => ({ ...prev, contactEmail: e.target.value }))} />
              <Input placeholder="来源" value={form.source} onChange={(e) => setForm((prev) => ({ ...prev, source: e.target.value }))} />
              <Input placeholder="客户类型" value={form.type} onChange={(e) => setForm((prev) => ({ ...prev, type: e.target.value }))} />
              <div className="md:col-span-2">
                <Button type="submit" disabled={submitting}>{submitting ? "提交中..." : "新增客户"}</Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">客户数据</CardTitle>
            <CardDescription>共 {total} 条记录，当前第 {page} / {totalPages} 页。</CardDescription>
          </CardHeader>
          <CardContent>
            {error ? <p className="mb-4 text-sm text-red-600">{error}</p> : null}
            {loading ? (
              <p className="text-sm text-gray-500">加载中...</p>
            ) : items.length === 0 ? (
              <p className="text-sm text-gray-500">暂无客户数据</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm">
                  <thead>
                    <tr className="text-left text-gray-500">
                      <th className="px-3 py-2 font-medium">客户名称</th>
                      <th className="px-3 py-2 font-medium">联系人</th>
                      <th className="px-3 py-2 font-medium">联系电话</th>
                      <th className="px-3 py-2 font-medium">邮箱</th>
                      <th className="px-3 py-2 font-medium">类型</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {items.map((item) => (
                      <tr key={item.id} className="text-gray-700">
                        <td className="px-3 py-3 font-medium">{item.name}</td>
                        <td className="px-3 py-3">{item.contactPerson || "-"}</td>
                        <td className="px-3 py-3">{item.contactPhone || "-"}</td>
                        <td className="px-3 py-3">{item.contactEmail || "-"}</td>
                        <td className="px-3 py-3">{item.type || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-4 flex items-center justify-between gap-3">
              <Button type="button" variant="outline" disabled={page <= 1 || loading} onClick={() => void loadCustomers(page - 1, keyword)}>上一页</Button>
              <span className="text-sm text-gray-500">第 {page} 页 / 共 {totalPages} 页</span>
              <Button type="button" variant="outline" disabled={page >= totalPages || loading} onClick={() => void loadCustomers(page + 1, keyword)}>下一页</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
