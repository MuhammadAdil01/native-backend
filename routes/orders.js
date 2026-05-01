const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Order = require('../models/Order');

// POST /api/orders
// Create a new order
router.post('/', auth, async (req, res) => {
    try {
        const { items, totalAmount } = req.body;

        if (!items || items.length === 0) {
            return res.status(400).json({ message: 'No order items' });
        }

        const newOrder = new Order({
            user: req.user.id, // from auth middleware
            items,
            totalAmount
        });

        const savedOrder = await newOrder.save();
        
        res.status(201).json({
            message: 'Order placed successfully',
            order: savedOrder
        });

    } catch (error) {
        console.error('Failed to create order:', error);
        res.status(500).json({ message: 'Server error while placing order' });
    }
});

// GET /api/orders
// Get all orders for the logged-in user
router.get('/', auth, async (req, res) => {
    try {
        const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 });
        res.status(200).json(orders);
    } catch (error) {
        console.error('Failed to fetch orders:', error);
        res.status(500).json({ message: 'Server error while fetching orders' });
    }
});

// GET /api/orders/stats
// Admin only: Get dashboard statistics
const admin = require('../middleware/admin');
const User = require('../models/User');

router.get('/stats', auth, admin, async (req, res) => {
    try {
        const totalSales = await Order.aggregate([
            { $match: { status: 'Completed' } },
            { $group: { _id: null, total: { $sum: '$totalAmount' } } }
        ]);

        const totalUsers = await User.countDocuments({ role: 'user' });
        
        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);
        
        console.log('Fetching stats for today starting from:', startOfToday);
        
        const todayOrders = await Order.countDocuments({
            createdAt: { $gte: startOfToday }
        });

        const todayRevenue = await Order.aggregate([
            { 
                $match: { 
                    status: 'Completed', 
                    createdAt: { $gte: startOfToday } 
                } 
            },
            { $group: { _id: null, total: { $sum: '$totalAmount' } } }
        ]);

        const recentOrders = await Order.find()
            .populate('user', 'name email')
            .sort({ createdAt: -1 })
            .limit(5);

        res.status(200).json({
            totalSales: totalSales[0]?.total || 0,
            totalUsers,
            todayOrders,
            todayRevenue: todayRevenue[0]?.total || 0,
            recentOrders
        });
    } catch (error) {
        console.error('Failed to fetch stats:', error);
        res.status(500).json({ message: 'Server error while fetching stats' });
    }
});

// GET /api/orders/:id
// Admin only: Get details of a specific order
router.get('/:id', auth, admin, async (req, res) => {
    try {
        const order = await Order.findById(req.params.id).populate('user', 'name email');
        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }
        res.status(200).json(order);
    } catch (error) {
        console.error('Failed to fetch order details:', error);
        res.status(500).json({ message: 'Server error while fetching order details' });
    }
});

// PATCH /api/orders/:id/status
// Admin only: Update order status
router.patch('/:id/status', auth, admin, async (req, res) => {
    try {
        const { status } = req.body;
        const validStatuses = ['Pending', 'Processing', 'Completed', 'Cancelled'];

        if (!validStatuses.includes(status)) {
            return res.status(400).json({ message: 'Invalid status' });
        }

        const order = await Order.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true }
        ).populate('user', 'name email');

        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        res.status(200).json({
            message: 'Order status updated successfully',
            order
        });
    } catch (error) {
        console.error('Failed to update order status:', error);
        res.status(500).json({ message: 'Server error while updating order status' });
    }
});

module.exports = router;
