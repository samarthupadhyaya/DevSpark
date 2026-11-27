const adminAuth= (req, res, next) => {
  const token = "fhrbhbkgfgrrrgreg";
  const isAdminAuthorized = token === "fhrbhbkgfgrrrgreg";
  if (!isAdminAuthorized) {
  res.status(401).send("unauthorized");
    next();
  } else {
    next();
  }
}

const userAdmin= (req, res, next) => {
  const token = "fhrbhbkgfgrrrgreg";
  const isAdminAuthorized = token === "fhrbhbkgfgrrrgreg";
  if (!isAdminAuthorized) {
  res.status(401).send("unauthorized");
    next();
  } else {
    next();
  }
}

module.exports={
    userAdmin,
    adminAuth
}