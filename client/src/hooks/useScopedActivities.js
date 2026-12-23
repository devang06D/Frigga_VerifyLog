import { useState, useEffect, useCallback, useRef } from "react";
import { activityApi } from "../api/activity.api";
import { getEntityId } from "../utils/format";
import { getApiError, isCanceledError } from "../utils/apiError";
import { isScopePotentiallyCapped } from "../utils/analytics";

/**
 * Loads active (non-archived) activities for either a single selected project
 * or every project within the active team. Cancels stale requests when scope changes.
 */
export default function useScopedActivities({
  teamId,
  projects = [],
  projectId = "",
  enabled = true
}) {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isCapped, setIsCapped] = useState(false);
  const [lastFetchedAt, setLastFetchedAt] = useState(null);

  const abortRef = useRef(null);
  const requestIdRef = useRef(0);

  const targetProjectsKey = projectId
    ? `single:${projectId}`
    : projects.map(p => getEntityId(p)).filter(Boolean).sort().join(",");

  const fetchActivities = useCallback(async () => {
    if (!enabled || !teamId) {
      setActivities([]);
      setError("");
      setIsCapped(false);
      setLoading(false);
      return;
    }

    const scopedProjects = projectId
      ? projects.filter(p => getEntityId(p) === projectId)
      : projects;

    if (scopedProjects.length === 0) {
      setActivities([]);
      setError("");
      setIsCapped(false);
      setLoading(false);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const reqId = ++requestIdRef.current;

    setLoading(true);
    setError("");

    try {
      const results = await Promise.all(
        scopedProjects.map(async (project) => {
          const pid = getEntityId(project);
          const data = await activityApi.getAll(teamId, pid, {
            signal: controller.signal
          });
          const list = Array.isArray(data?.activities) ? data.activities : [];
          return {
            count: data?.count ?? list.length,
            activities: list.map(activity => ({
              ...activity,
              _teamId: teamId,
              _projectId: pid,
              _projectName: project.name,
              _projectStatus: project.status
            }))
          };
        })
      );

      if (reqId !== requestIdRef.current) return;

      const merged = results
        .flatMap(item => item.activities)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      setActivities(merged);
      setIsCapped(isScopePotentiallyCapped(results.map(item => item.count)));
      setLastFetchedAt(new Date());
    } catch (err) {
      if (isCanceledError(err) || reqId !== requestIdRef.current) return;
      setError(getApiError(err));
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, teamId, projectId, targetProjectsKey]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        fetchActivities();
      }
    });
    return () => {
      active = false;
      abortRef.current?.abort();
    };
  }, [fetchActivities]);

  return {
    activities,
    loading,
    error,
    isCapped,
    lastFetchedAt,
    refresh: fetchActivities
  };
}
