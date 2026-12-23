import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef
} from "react";

import useAuth from "../hooks/useAuth";
import { teamApi } from "../api/team.api";
import { projectApi } from "../api/project.api";
import { WORKSPACE_STORAGE_KEYS } from "../config/constants";
import { getApiError, isCanceledError } from "../utils/apiError";
import { getEntityId, getMyRoleInTeam } from "../utils/format";
import { WorkspaceContext } from "./workspaceContextInstance";

function readStoredId(key) {
  try {
    return localStorage.getItem(key) || "";
  } catch {
    return "";
  }
}

function writeStoredId(key, value) {
  try {
    if (value) {
      localStorage.setItem(key, value);
    } else {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage quota or privacy-mode failures
  }
}

export function WorkspaceProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const userId = getEntityId(user);

  const [teams, setTeams] = useState([]);
  const [selectedTeamId, setSelectedTeamIdState] = useState("");
  const [selectedTeamDetails, setSelectedTeamDetails] = useState(null);
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectIdState] = useState("");

  const [loadingTeams, setLoadingTeams] = useState(false);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [teamsError, setTeamsError] = useState("");
  const [projectsError, setProjectsError] = useState("");

  const teamsAbortRef = useRef(null);
  const projectsAbortRef = useRef(null);
  const teamsReqIdRef = useRef(0);
  const projectsReqIdRef = useRef(0);

  const clearWorkspace = useCallback(() => {
    teamsAbortRef.current?.abort();
    projectsAbortRef.current?.abort();

    setTeams([]);
    setSelectedTeamIdState("");
    setSelectedTeamDetails(null);
    setProjects([]);
    setSelectedProjectIdState("");
    setLoadingTeams(false);
    setLoadingProjects(false);
    setTeamsError("");
    setProjectsError("");

    writeStoredId(WORKSPACE_STORAGE_KEYS.TEAM_ID, "");
    writeStoredId(WORKSPACE_STORAGE_KEYS.PROJECT_ID, "");
  }, []);

  const refreshTeams = useCallback(async (preferredTeamId = null) => {
    if (!isAuthenticated) return [];

    teamsAbortRef.current?.abort();
    const controller = new AbortController();
    teamsAbortRef.current = controller;
    const reqId = ++teamsReqIdRef.current;

    setLoadingTeams(true);
    setTeamsError("");

    try {
      const data = await teamApi.getAll({ signal: controller.signal });
      if (reqId !== teamsReqIdRef.current) return [];

      const list = Array.isArray(data?.teams) ? data.teams : [];
      setTeams(list);

      setSelectedTeamIdState(current => {
        const candidate =
          preferredTeamId ||
          current ||
          readStoredId(WORKSPACE_STORAGE_KEYS.TEAM_ID);

        const match = list.find(team => getEntityId(team) === candidate);
        const nextId = match
          ? getEntityId(match)
          : (list[0] ? getEntityId(list[0]) : "");

        writeStoredId(WORKSPACE_STORAGE_KEYS.TEAM_ID, nextId);
        return nextId;
      });

      return list;
    } catch (error) {
      if (isCanceledError(error) || reqId !== teamsReqIdRef.current) {
        return [];
      }
      setTeamsError(getApiError(error));
      return [];
    } finally {
      if (reqId === teamsReqIdRef.current) {
        setLoadingTeams(false);
      }
    }
  }, [isAuthenticated]);

  const refreshProjects = useCallback(async (teamId = selectedTeamId, preferredProjectId = null) => {
    if (!isAuthenticated || !teamId) {
      setProjects([]);
      setSelectedProjectIdState("");
      setSelectedTeamDetails(null);
      setProjectsError("");
      setLoadingProjects(false);
      return [];
    }

    projectsAbortRef.current?.abort();
    const controller = new AbortController();
    projectsAbortRef.current = controller;
    const reqId = ++projectsReqIdRef.current;

    setLoadingProjects(true);
    setProjectsError("");

    try {
      const [projectData, teamData] = await Promise.all([
        projectApi.getAll(teamId, { signal: controller.signal }),
        teamApi.getById(teamId, { signal: controller.signal })
      ]);

      if (reqId !== projectsReqIdRef.current) return [];

      const list = Array.isArray(projectData?.projects)
        ? projectData.projects
        : [];

      setProjects(list);
      setSelectedTeamDetails(teamData?.team || null);

      setSelectedProjectIdState(current => {
        const candidate =
          preferredProjectId !== null
            ? preferredProjectId
            : (current || readStoredId(WORKSPACE_STORAGE_KEYS.PROJECT_ID));

        if (candidate === "all") {
          return "all";
        }

        const match = list.find(project => getEntityId(project) === candidate);
        const nextId = match ? getEntityId(match) : "";
        writeStoredId(WORKSPACE_STORAGE_KEYS.PROJECT_ID, nextId);
        return nextId;
      });

      return list;
    } catch (error) {
      if (isCanceledError(error) || reqId !== projectsReqIdRef.current) {
        return [];
      }
      setProjectsError(getApiError(error));
      return [];
    } finally {
      if (reqId === projectsReqIdRef.current) {
        setLoadingProjects(false);
      }
    }
  }, [isAuthenticated, selectedTeamId]);

  const refreshSelectedTeam = useCallback(async (teamId = selectedTeamId) => {
    if (!isAuthenticated || !teamId) return null;
    try {
      const data = await teamApi.getById(teamId);
      if (teamId === selectedTeamId) {
        setSelectedTeamDetails(data?.team || null);
      }
      return data?.team || null;
    } catch {
      return null;
    }
  }, [isAuthenticated, selectedTeamId]);

  const selectTeam = useCallback((teamId) => {
    const nextId = teamId || "";
    setSelectedTeamIdState(nextId);
    setSelectedProjectIdState("");
    setProjects([]);
    setSelectedTeamDetails(null);
    writeStoredId(WORKSPACE_STORAGE_KEYS.TEAM_ID, nextId);
    writeStoredId(WORKSPACE_STORAGE_KEYS.PROJECT_ID, "");
  }, []);

  const selectProject = useCallback((projectId) => {
    const nextId = projectId || "";
    setSelectedProjectIdState(nextId);
    writeStoredId(
      WORKSPACE_STORAGE_KEYS.PROJECT_ID,
      nextId === "all" ? "" : nextId
    );
  }, []);

  // Load teams when authenticated user changes; clear asynchronously on logout
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      if (!isAuthenticated || !userId) {
        clearWorkspace();
      } else {
        refreshTeams();
      }
    });

    return () => {
      active = false;
      teamsAbortRef.current?.abort();
      projectsAbortRef.current?.abort();
    };
  }, [isAuthenticated, userId, refreshTeams, clearWorkspace]);

  // Load projects & populated team details when selected team changes
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      if (!isAuthenticated || !selectedTeamId) {
        setProjects([]);
        setSelectedTeamDetails(null);
        setSelectedProjectIdState("");
      } else {
        refreshProjects(selectedTeamId);
      }
    });

    return () => {
      active = false;
    };
  }, [isAuthenticated, selectedTeamId, refreshProjects]);

  const selectedTeam = useMemo(() => {
    if (
      selectedTeamDetails &&
      getEntityId(selectedTeamDetails) === selectedTeamId
    ) {
      return selectedTeamDetails;
    }
    return teams.find(team => getEntityId(team) === selectedTeamId) || null;
  }, [teams, selectedTeamDetails, selectedTeamId]);

  const selectedProject = useMemo(() => {
    if (!selectedProjectId || selectedProjectId === "all") return null;
    return projects.find(project => getEntityId(project) === selectedProjectId) || null;
  }, [projects, selectedProjectId]);

  const currentRole = useMemo(() => {
    return getMyRoleInTeam(selectedTeam, user);
  }, [selectedTeam, user]);

  const value = useMemo(() => ({
    teams,
    selectedTeam,
    selectedTeamId,
    selectedTeamDetails,
    projects,
    selectedProject,
    selectedProjectId,
    currentRole,
    loadingTeams,
    loadingProjects,
    teamsError,
    projectsError,
    selectTeam,
    selectProject,
    refreshTeams,
    refreshProjects,
    refreshSelectedTeam,
    clearWorkspace
  }), [
    teams,
    selectedTeam,
    selectedTeamId,
    selectedTeamDetails,
    projects,
    selectedProject,
    selectedProjectId,
    currentRole,
    loadingTeams,
    loadingProjects,
    teamsError,
    projectsError,
    selectTeam,
    selectProject,
    refreshTeams,
    refreshProjects,
    refreshSelectedTeam,
    clearWorkspace
  ]);

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}
