const Review = require("./models/review.js");
const ExpressError = require("./utils/ExpressError.js");
const { listingSchema, reviewSchema } = require("./schema.js");

module.exports.isLoggedIn = (req, res, next) => {
    if (!req.isAuthenticated()) {
        req.session.redirectUrl = req.method === "POST"
            ? `/listings/${req.params.id}`
            : req.originalUrl;

        req.flash("error", "You must be logged in!");
        return res.redirect("/login");
    }
    next();
};

// Admin Middleware
module.exports.isAdmin = (req, res, next) => {
    if (!req.isAuthenticated()) {
        req.flash("error", "Please login first!");
        return res.redirect("/login");
    }

    if (req.user.role !== "admin") {
        req.flash("error", "Admin access required!");
        return res.redirect("/listings");
    }

    next();
};
module.exports.saveRedirectUrl = (req, res, next) => {
    if (req.session.redirectUrl) {
        res.locals.redirectUrl = req.session.redirectUrl;
    }
    next();
}

module.exports.validatelisting = (req, res, next) => {
    if (req.file) {
        req.body.listing.image = {
            url: req.file.path,
            filename: req.file.filename,
        };
    }

    const { error } = listingSchema.validate(req.body);

    if (error) {
        const errMsg = error.details.map((el) => el.message).join(", ");
        throw new ExpressError(400, errMsg);
    }

    next();
};

module.exports.validateReview = (req, res, next) => {
    let { error } = reviewSchema.validate(req.body);
    if (error) {
        let errMsg = error.details.map((el) => el.message).join(",");
        throw new ExpressError(400, errMsg);
    } else {
        next();
    }
};

module.exports.isReviewAuthor = async (req, res, next) => {

    let { id, reviewId } = req.params;

    let review = await Review.findById(reviewId);

    if (!review) {
        req.flash("error", "Review not found!");
        return res.redirect(`/listings/${req.params.id}`);
    }

    if (!review.author.equals(res.locals.currUser._id) && req.user.role !== "admin") {
        req.flash("error", "You are not the author!");
        return res.redirect(`/listings/${id}`);
    }
    next();

};
