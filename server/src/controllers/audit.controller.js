import mongoose from "mongoose";
import AuditLog from "../models/AuditLog.js";
import Activity from "../models/Activity.js";

export const getActivityAuditLogs = async (
  req,
  res
) => {

  try {

    const { activityId } = req.params;

    if (
      !mongoose.isObjectIdOrHexString(activityId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid activity ID"
      });
    }

    const activity = await Activity.findOne({
      _id: activityId,
      team: req.team._id,
      project: req.project._id
    });

    if (!activity) {
      return res.status(404).json({
        success: false,
        message: "Activity not found"
      });
    }

    const logs = await AuditLog.find({
      team: req.team._id,
      project: req.project._id,
      activity: activityId
    })
      .sort({ createdAt: -1, _id: -1 })
      .limit(100)
      .populate("actor", "name")
      .lean();

    return res.status(200).json({
      success: true,

      data: {
        logs,
        count: logs.length
      }
    });

  } catch (error) {

    console.error(
      "Audit retrieval failed:",
      error.name
    );

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve audit logs"
    });
  }
};