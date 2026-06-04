"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { AppLayout } from "@/components/layout/app-layout";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api-client";
import { useAuth } from "@/stores/auth-store";

type ProjectCustomer = {
  id: string;
  name: string;
  contactPerson: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
};

type ProjectDetail = {
  id: string;
  customerId: string;
  responsibleUserId: string | null;
  name: string;
  code: string;
  type: string | null;
  location: string | null;
  deliveryDate: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  customer: ProjectCustomer | null;
};

const nextStatusMap: Record<string, string[]> = {
  draft: ["quoting"],
  quoting: ["pending_approval"],
  pending_approval: ["approved", "rejected"],
  approved: ["in_production"],
  in_production: ["qa"],
  qa: ["installing"],
  installing: ["delivered"],
  delivered: ["closed"],
};

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const { permissions } = useAuth();
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [error, setError] = useState("");

  const canUpdateProject = permissions.includes("project:update") || permissions.includes("project:create");
  const availableNextStatuses = useMemo(() => {
    if (!project) return [] as string[];
    return nextStatusMap[project.status] || [];
  }, [project]);

  const loadProject = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.get<ProjectDetail>("/projects/" + params.id);
      setProject(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载项目详情失败");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (params?.id) {
      void loadProject();
    }
  }, [params?.id]);

  const handleStatusChange = async (status: string) => {
    if (!project) return;
    setUpdatingStatus(true);
    setError("");
    try {
      const updated = await api.patch<ProjectDetail>("/projects/" + project.id + "/status", { status });
      setProject(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "更新状态失败");
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">项目详情</h1>
          <p className="mt-1 text-sm text-gray-500">展示项目信息、状态流转和 Day 4C 文件占位。</p>
        </div>

        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        {loading ? (
          <Card><CardContent className="pt-6"><p className="text-sm text-gray-500">加载中...</p></CardContent></Card>
        ) : !project ? (
          <Card><CardContent className="pt-6"><p className="text-sm text-gray-500">未找到项目</p></CardContent></Card>
        ) : (
          <>
            <Card>
              <CardHeader>
                <CardTitle>{project.name}</CardTitle>
                <CardDescription>项目编号：{project.code}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2">
                  <div><p className="text-sm text-gray-500">客户</p><p className="mt-1 text-sm font-medium text-gray-900">{project.customer?.name || "-"}</p></div>
                  <div><p className="text-sm text-gray-500">状态</p><div className="mt-1"><StatusBadge status={project.status} /></div></div>
                  <div><p className="text-sm text-gray-500">交付日期</p><p className="mt-1 text-sm font-medium text-gray-900">{project.deliveryDate ? new Date(project.deliveryDate).toLocaleDateString() : "-"}</p></div>
                  <div><p className="text-sm text-gray-500">项目地点</p><p className="mt-1 text-sm font-medium text-gray-900">{project.location || "-"}</p></div>
                  <div><p className="text-sm text-gray-500">项目类型</p><p className="mt-1 text-sm font-medium text-gray-900">{project.type || "-"}</p></div>
                  <div><p className="text-sm text-gray-500">负责人</p><p className="mt-1 text-sm font-medium text-gray-900">{project.responsibleUserId || "-"}</p></div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">文件列表</CardTitle>
                <CardDescription>Day 4C 不调用文件接口，只显示占位内容。</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-500">文件列表待实现</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">状态时间线</CardTitle>
                <CardDescription>当前用 updatedAt 展示最近状态更新时间。</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm text-gray-700">
                  <p>当前状态：{project.status}</p>
                  <p>最近更新时间：{new Date(project.updatedAt).toLocaleString()}</p>
                  <p>创建时间：{new Date(project.createdAt).toLocaleString()}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">状态流转</CardTitle>
                <CardDescription>仅展示当前状态允许的下一步。</CardDescription>
              </CardHeader>
              <CardContent>
                {!canUpdateProject ? (
                  <p className="text-sm text-gray-500">当前用户无项目更新权限</p>
                ) : availableNextStatuses.length === 0 ? (
                  <p className="text-sm text-gray-500">当前状态没有可用的下一步</p>
                ) : (
                  <div className="flex flex-wrap gap-3">
                    {availableNextStatuses.map((status) => (
                      <Button key={status} type="button" variant="outline" disabled={updatingStatus} onClick={() => void handleStatusChange(status)}>
                        {updatingStatus ? "处理中..." : "切换到 " + status}
                      </Button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AppLayout>
  );
}
