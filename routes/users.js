const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const User = require('../models/User');
const Order = require('../models/Order');

// GET /api/users
// Admin only: Get all users
router.get('/', auth, admin, async (req, res) => {
    try {
        const users = await User.find({ role: 'user' }).select('-password').sort({ createdAt: -1 });
        res.status(200).json(users);
    } catch (error) {
        console.error('Failed to fetch users:', error);
        res.status(500).json({ message: 'Server error while fetching users' });
    }
});

// DELETE /api/users/:id
// Admin only: Delete a user
router.delete('/:id', auth, admin, async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (user.role === 'admin') {
            return res.status(403).json({ message: 'Cannot delete admin users' });
        }

        // Delete user's orders too (optional but clean)
        await Order.deleteMany({ user: req.params.id });
        
        await User.findByIdAndDelete(req.params.id);

        res.status(200).json({ message: 'User and their orders deleted successfully' });
    } catch (error) {
        console.error('Failed to delete user:', error);
        res.status(500).json({ message: 'Server error while deleting user' });
    }
});

module.exports = router;
