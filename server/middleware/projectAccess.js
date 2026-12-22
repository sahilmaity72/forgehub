import mongoose from "mongoose";
import Project from "../models/Project.js";

// Loads req.project from :id in the URL. Always authorizes from the database
// document and req.user._id, never from IDs sent in the request body.
export const loadProject = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    req.project = project;
    next();
  } catch (error) {
    console.error("Load project error:", error.message);
    return res.status(500).json({ message: "Server error" });
  }
};

export const requireOwner = (req, res, next) => {
  if (!req.project?.owner.equals(req.user._id)) {
    return res
      .status(403)
      .json({ message: "Only the project owner can perform this action" });
  }
  next();
};

export const requireMember = (req, res, next) => {
  const isOwner = req.project?.owner.equals(req.user._id);
  const isMember = req.project?.members.some((memberId) =>
    memberId.equals(req.user._id)
  );

  if (!isOwner && !isMember) {
    return res
      .status(403)
      .json({ message: "You must be a member of this team" });
  }
  next();
};
