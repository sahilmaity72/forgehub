import mongoose from "mongoose";
import Project from "../models/Project.js";
import { validateProjectInput } from "../utils/projectValidators.js";
import { buildProjectQuery } from "../utils/projectQueryBuilder.js";

function withMemberCount(doc) {
  return {
    ...doc,
    memberCount: Array.isArray(doc.members) ? doc.members.length : 0,
  };
}

export const createProject = async (req, res) => {
  try {
    const { data, error } = validateProjectInput(req.body);
    if (error) return res.status(400).json({ message: error });

    // Owner and initial member always come from the verified JWT, never req.body.
    const project = await Project.create({
      ...data,
      owner: req.user._id,
      members: [req.user._id],
    });

    await project.populate("owner", "name avatar");
    return res.status(201).json(project);
  } catch (error) {
    console.error("Create project error:", error.message);
    return res.status(500).json({ message: "Server error" });
  }
};

export const listProjects = async (req, res) => {
  try {
    const { filter, sort, page, limit, skip } = buildProjectQuery(req.query);
    const total = await Project.countDocuments(filter);
    let projects;

    if (sort === "popular") {
      // memberCount is a virtual, so aggregate computes $size for accurate sorting.
      projects = await Project.aggregate([
        { $match: filter },
        { $addFields: { memberCount: { $size: "$members" } } },
        { $sort: { memberCount: -1, createdAt: -1 } },
        { $skip: skip },
        { $limit: limit },
        {
          $lookup: {
            from: "users",
            localField: "owner",
            foreignField: "_id",
            as: "owner",
            pipeline: [{ $project: { name: 1, avatar: 1 } }],
          },
        },
        { $unwind: { path: "$owner", preserveNullAndEmptyArrays: true } },
      ]);
    } else {
      const sortOrder = sort === "oldest" ? { createdAt: 1 } : { createdAt: -1 };
      const docs = await Project.find(filter)
        .sort(sortOrder)
        .skip(skip)
        .limit(limit)
        .populate("owner", "name avatar")
        .lean();
      // .lean() skips Mongoose virtuals, so attach memberCount manually.
      projects = docs.map(withMemberCount);
    }

    return res.status(200).json({
      projects,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error("List projects error:", error.message);
    return res.status(500).json({ message: "Server error" });
  }
};

export const getProject = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    const project = await Project.findById(id)
      .populate("owner", "name avatar")
      .populate("members", "name avatar skills");

    if (!project) return res.status(404).json({ message: "Project not found" });
    return res.status(200).json(project);
  } catch (error) {
    console.error("Get project error:", error.message);
    return res.status(500).json({ message: "Server error" });
  }
};

export const getMyProjects = async (req, res) => {
  try {
    const docs = await Project.find({
      $or: [{ owner: req.user._id }, { members: req.user._id }],
    })
      .sort({ createdAt: -1 })
      .populate("owner", "name avatar")
      .lean();

    const projects = docs.map((doc) => {
      const ownerId = doc.owner?._id || doc.owner;
      const myRole = String(ownerId) === String(req.user._id) ? "owner" : "member";
      return { ...withMemberCount(doc), myRole };
    });

    return res.status(200).json({ projects });
  } catch (error) {
    console.error("Get my projects error:", error.message);
    return res.status(500).json({ message: "Server error" });
  }
};

export const updateProject = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    const project = await Project.findById(id);
    if (!project) return res.status(404).json({ message: "Project not found" });

    if (!project.owner.equals(req.user._id)) {
      return res.status(403).json({ message: "Only the project owner can edit this project" });
    }

    const { data, error } = validateProjectInput(req.body, { isPartial: true });
    if (error) return res.status(400).json({ message: error });

    if (data.maxTeamSize !== undefined && data.maxTeamSize < project.members.length) {
      return res.status(400).json({
        message: `maxTeamSize cannot be less than current member count (${project.members.length})`,
      });
    }

    Object.assign(project, data);
    await project.save();
    await project.populate("owner", "name avatar");
    await project.populate("members", "name avatar skills");

    return res.status(200).json(project);
  } catch (error) {
    console.error("Update project error:", error.message);
    return res.status(500).json({ message: "Server error" });
  }
};

export const deleteProject = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    const project = await Project.findById(id);
    if (!project) return res.status(404).json({ message: "Project not found" });

    if (!project.owner.equals(req.user._id)) {
      return res.status(403).json({ message: "Only the project owner can delete this project" });
    }

    await project.deleteOne();
    return res.status(200).json({ message: "Project deleted" });
  } catch (error) {
    console.error("Delete project error:", error.message);
    return res.status(500).json({ message: "Server error" });
  }
};
