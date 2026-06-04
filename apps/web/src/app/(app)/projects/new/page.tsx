"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AppLayout } from "@/components/layout/app-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api-client";

type Customer = {
  id: string;
  name: string;
};

type CustomerListResponse = {
  items: Customer[];
  total: number;
  page: number;
  pageSize: number;
};

type CreateProjectResponse = {
  id: string;
};

type ProjectFormState = {
  customerId: string;
  name: string;
  code: string;
  type: string;
  location: string;
  deliveryDate: string;
  responsibleUserId: string;
};

type QuickCustomerFormState = {
  name: string;
  contactPerson: string;
  contactPhone: string;
};

const initialProjectForm: ProjectFormState = {
  customerId: "",
  name: "",
  code: "",
  type: "",
  location: "",
  deliveryDate: "",
  responsibleUserId: "user-pm",
};

const initialQuickCustomerForm: QuickCustomerFormState = {
  name: "",
  contactPerson: "",
  contactPhone: "",
};

export default function ProjectNewPage() {
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [projectForm, setProjectForm] = useState<ProjectFormState>(initialProjectForm);
  const [quickCustomerForm, setQuickCustomerForm] = useState<QuickCustomerFormState>(initialQuickCustomerForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [creatingCustomer, setCreatingCustomer] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const canSubmit = useMemo(() => {
    return Boolean(projectForm.customerId && projectForm.name.trim() && projectForm.code.trim());
  }, [projectForm]);

  const loadCustomers = async () => {
    const data = await api.get<CustomerListResponse>("/customers?page=1&pageSize=100");
    setCustomers(data.items);
    if (!projectForm.customerId && data.items[0]) {
      setProjectForm((prev) => ({ ...prev, customerId: data.items[0].id }));
    }
  };

  useEffect(() => {
    void (async () => {
      setLoading(true);
      setError("");
      try {
        await loadCustomers();
      } catch (err) {
        setError(err instanceof Error ? err.message : "加载客户失败");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleQuickCreateCustomer = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!quickCustomerForm.name.trim()) {
      setError("快速新建客户时，客户名称不能为空");
      return;
    }

    setCreatingCustomer(true);
    setError("");
    setSuccess("");
    try {
      const customer = await api.post<Customer>("/customers", {
        name: quickCustomerForm.name.trim(),
        contactPerson: quickCustomerForm.contactPerson.trim() || undefined,
        contactPhone: quickCustomerForm.contactPhone.trim() || undefined,
      });
      await loadCustomers();
      setProjectForm((prev) => ({ ...prev, customerId: customer.id }));
      setQuickCustomerForm(initialQuickCustomerForm);
      setSuccess("已快速新建客户，并自动选中。");
    } catch (err) {
      setError(err instanceof Error ? err.message : "快速新建客户失败");
    } finally {
      setCreatingCustomer(false);
    }
  };

  const handleCreateProject = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSubmit) {
      setError("请填写客户、项目名称、项目编号");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const project = await api.post<CreateProjectResponse>("/projects", {
        customerId: projectForm.customerId,
        name: projectForm.name.trim(),
        code: projectForm.code.trim(),
        type: projectForm.type.trim() || undefined,
        location: projectForm.location.trim() || undefined,
        deliveryDate: projectForm.deliveryDate ? new Date(projectForm.deliveryDate).toISOString() : undefined,
        responsibleUserId: projectForm.responsibleUserId.trim() || undefined,
      });
      router.push("/projects/" + project.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "创建项目失败");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">新建项目</h1>
          <p className="mt-1 text-sm text-gray-500">使用 Day 4B Projects API 创建项目，并支持快速新建客户。</p>
        </div>

        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        {success ? <p className="text-sm text-green-600">{success}</p> : null}

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">项目表单</CardTitle>
            <CardDescription>客户下拉来自 Day 4A Customers API。</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-gray-500">加载中...</p>
            ) : (
              <form onSubmit={handleCreateProject} className="grid gap-3 md:grid-cols-2">
                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm font-medium text-gray-700">客户</label>
                  <select className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={projectForm.customerId} onChange={(e) => setProjectForm((prev) => ({ ...prev, customerId: e.target.value }))}>
                    <option value="">请选择客户</option>
                    {customers.map((customer) => (
                      <option key={customer.id} value={customer.id}>{customer.name}</option>
                    ))}
                  </select>
                </div>

                <Input placeholder="项目名称 *" value={projectForm.name} onChange={(e) => setProjectForm((prev) => ({ ...prev, name: e.target.value }))} />
                <Input placeholder="项目编号 *" value={projectForm.code} onChange={(e) => setProjectForm((prev) => ({ ...prev, code: e.target.value }))} />
                <Input placeholder="项目类型" value={projectForm.type} onChange={(e) => setProjectForm((prev) => ({ ...prev, type: e.target.value }))} />
                <Input placeholder="项目地点" value={projectForm.location} onChange={(e) => setProjectForm((prev) => ({ ...prev, location: e.target.value }))} />
                <Input type="date" value={projectForm.deliveryDate} onChange={(e) => setProjectForm((prev) => ({ ...prev, deliveryDate: e.target.value }))} />
                <Input placeholder="负责人用户ID" value={projectForm.responsibleUserId} onChange={(e) => setProjectForm((prev) => ({ ...prev, responsibleUserId: e.target.value }))} />
                <div className="md:col-span-2">
                  <Button type="submit" disabled={!canSubmit || saving}>{saving ? "创建中..." : "创建项目"}</Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">快速新建客户</CardTitle>
            <CardDescription>如果下拉中没有目标客户，可先创建客户再回填到项目表单。</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleQuickCreateCustomer} className="grid gap-3 md:grid-cols-2">
              <Input placeholder="客户名称 *" value={quickCustomerForm.name} onChange={(e) => setQuickCustomerForm((prev) => ({ ...prev, name: e.target.value }))} />
              <Input placeholder="联系人" value={quickCustomerForm.contactPerson} onChange={(e) => setQuickCustomerForm((prev) => ({ ...prev, contactPerson: e.target.value }))} />
              <Input placeholder="联系电话" value={quickCustomerForm.contactPhone} onChange={(e) => setQuickCustomerForm((prev) => ({ ...prev, contactPhone: e.target.value }))} />
              <div className="md:col-span-2">
                <Button type="submit" variant="outline" disabled={creatingCustomer}>{creatingCustomer ? "创建中..." : "+ 快速新建客户"}</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
