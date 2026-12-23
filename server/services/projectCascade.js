import CollaborationRequest from "../models/CollaborationRequest.js";
import Task from "../models/Task.js";
import Message from "../models/Message.js";
import Notification from "../models/Notification.js";
import ProjectBookmark from "../models/ProjectBookmark.js";
import ProjectView from "../models/ProjectView.js";
import { deleteShowcaseAndChildren } from "./showcaseService.js";

// Shared best-effort cascade cleanup used by BOTH owner deleteProject and admin deleteProjectAsAdmin.
export async function deleteProjectCascade(project) {
  const projectId = project?._id || project;
  if (!projectId) return;

  await Promise.all([
    CollaborationRequest.deleteMany({ project: projectId }),
    Task.deleteMany({ project: projectId }),
    Message.deleteMany({ project: projectId }),
    Notification.deleteMany({ project: projectId }),
    ProjectBookmark.deleteMany({ project: projectId }),
    ProjectView.deleteMany({ project: projectId }),
    deleteShowcaseAndChildren(projectId),
  ]);
}
