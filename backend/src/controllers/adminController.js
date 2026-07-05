import Problem from "../models/Problem.js";
import Contest from "../models/Contest.js";
import User from "../models/User.js";
import Submission from "../models/Submission.js";

/**
 * @desc    Get admin dashboard stats
 * @route   GET /api/admin/stats
 * @access  Admin only
 */
export const getStats = async (req, res) => {
  try {
    const [totalUsers, totalProblems, totalSubmissions, totalContests] =
      await Promise.all([
        User.countDocuments(),
        Problem.countDocuments(),
        Submission.countDocuments(),
        Contest.countDocuments(),
      ]);

    const recentUsers = await User.find()
      .select("firstName lastName email role createdAt")
      .sort({ createdAt: -1 })
      .limit(5);

    const recentSubmissions = await Submission.find()
      .select("userId problemSlug verdict language createdAt")
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("userId", "firstName lastName");

    return res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        totalProblems,
        totalSubmissions,
        totalContests,
        recentUsers,
        recentSubmissions,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get all users
 * @route   GET /api/admin/users
 * @access  Admin only
 */
export const getAllUsers = async (req, res) => {
  try {
    const page  = parseInt(req.query.page)  || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip  = (page - 1) * limit;

    const users = await User.find()
      .select("-password -refreshToken")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await User.countDocuments();

    return res.status(200).json({
      success: true,
      users,
      total,
      totalPages: Math.ceil(total / limit),
      page,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Update user role
 * @route   PUT /api/admin/users/:id/role
 * @access  Admin only
 */
export const updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;

    if (!["user", "admin", "problemsetter"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Role must be user, admin, or problemsetter",
      });
    }

    // Prevent admin from demoting themselves
    if (req.params.id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: "You cannot change your own role",
      });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    ).select("-password -refreshToken");

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    return res.status(200).json({ success: true, user });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get all problems (including unpublished)
 * @route   GET /api/admin/problems
 * @access  Admin only
 */
export const getAllProblemsAdmin = async (req, res) => {
  try {
    const page  = parseInt(req.query.page)  || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip  = (page - 1) * limit;

    const problems = await Problem.find()
      .select("title slug difficulty tags isPublished createdAt")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Problem.countDocuments();

    return res.status(200).json({
      success: true,
      problems,
      total,
      totalPages: Math.ceil(total / limit),
      page,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Toggle problem published status
 * @route   PUT /api/admin/problems/:slug/toggle-publish
 * @access  Admin only
 */
export const togglePublish = async (req, res) => {
  try {
    const problem = await Problem.findOne({ slug: req.params.slug });

    if (!problem) {
      return res.status(404).json({ success: false, message: "Problem not found" });
    }

    problem.isPublished = !problem.isPublished;
    await problem.save();

    return res.status(200).json({
      success: true,
      message: `Problem ${problem.isPublished ? "published" : "unpublished"}`,
      isPublished: problem.isPublished,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Get all contests (including unpublished)
 * @route   GET /api/admin/contests
 * @access  Admin only
 */
export const getAllContestsAdmin = async (req, res) => {
  try {
    const contests = await Contest.find()
      .select("title slug startTime endTime isPublished scoringMode createdAt")
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, contests });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Toggle contest published status
 * @route   PUT /api/admin/contests/:slug/toggle-publish
 * @access  Admin only
 */
export const toggleContestPublish = async (req, res) => {
  try {
    const contest = await Contest.findOne({ slug: req.params.slug });

    if (!contest) {
      return res.status(404).json({ success: false, message: "Contest not found" });
    }

    contest.isPublished = !contest.isPublished;
    await contest.save();

    return res.status(200).json({
      success: true,
      message: `Contest ${contest.isPublished ? "published" : "unpublished"}`,
      isPublished: contest.isPublished,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};