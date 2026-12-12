import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/tauri";
import type { AppConfig, DeployProfile, PackageOverride, RepoSnapshot } from "../types";

export function useRepo(onNotify: (text: string, tone?: "info" | "success" | "error") => void) {
  const [snapshot, setSnapshot] = useState<RepoSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const snap = await api.initRepo();
      setSnapshot(snap);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  const rescan = useCallback(async () => {
    try {
      const snap = await api.rescanRepo();
      setSnapshot(snap);
      setError(null);
    } catch (e) {
      setError(String(e));
    }
  }, []);

  const selectRepoPath = useCallback(
    async (path: string) => {
      setLoading(true);
      try {
        const snap = await api.setRepoPath(path);
        setSnapshot(snap);
        setError(null);
        onNotify("已切换软件仓库", "success");
      } catch (e) {
        onNotify(String(e), "error");
      } finally {
        setLoading(false);
      }
    },
    [onNotify],
  );

  const updateConfig = useCallback(
    async (next: AppConfig) => {
      setSnapshot((prev) => (prev ? { ...prev, config: next } : prev));
      try {
        await api.saveAppConfig(next);
      } catch (e) {
        onNotify(String(e), "error");
      }
    },
    [onNotify],
  );

  const updateProfiles = useCallback(
    async (profiles: DeployProfile[]) => {
      try {
        const cfg = await api.saveProfiles(profiles);
        setSnapshot((prev) => (prev ? { ...prev, config: cfg } : prev));
      } catch (e) {
        onNotify(String(e), "error");
      }
    },
    [onNotify],
  );

  const updatePackageOverride = useCallback(
    async (packageId: string, overrideCfg: PackageOverride | null) => {
      try {
        const cfg = await api.savePackageOverride(packageId, overrideCfg);
        setSnapshot((prev) => (prev ? { ...prev, config: cfg } : prev));
        onNotify("已保存启动配置", "success");
      } catch (e) {
        onNotify(String(e), "error");
      }
    },
    [onNotify],
  );

  useEffect(() => {
    void loadInitial();
  }, [loadInitial]);

  // Auto-refresh on external filesystem changes
  useEffect(() => {
    let unlisten: (() => void) | undefined;
    void api.onRepoChanged(() => {
      void rescan();
    }).then((fn) => {
      unlisten = fn;
    });
    return () => {
      unlisten?.();
    };
  }, [rescan]);

  return {
    snapshot,
    loading,
    error,
    rescan,
    selectRepoPath,
    updateConfig,
    updateProfiles,
    updatePackageOverride,
  };
}
